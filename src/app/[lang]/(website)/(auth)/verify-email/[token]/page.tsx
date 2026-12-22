"use client";
import { ROUTES } from "@/constants/routes";
import { EMAILS } from "@/constants/emails";
import { getAccountDeactivatedKey } from "@/utils/apiErrors";
import { ACCOUNT_READY_NOTICE, getCookie, rememberNotice } from "@/utils/helpers";
import { ApiUserVerifyEmail } from "need4deed-sdk";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export default function Page() {
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [deactivatedKey, setDeactivatedKey] = useState<string>();
  const { t } = useTranslation();
  const { token, lang } = useParams<{ token: string; lang: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const requested = useRef(false);

  useEffect(() => {
    if (!token || requested.current) return;
    requested.current = true;

    const goToLogin = () => {
      rememberNotice(ACCOUNT_READY_NOTICE);
      router.push(ROUTES.login(lang));
    };

    fetch(`/api/user/verify-email`, {
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ token }),
      headers: { "Content-Type": "application/json" },
    })
      .then(async (res) => {
        if (res.status === 409) {
          const { error } = (await res.json().catch(() => ({}))) as { error?: string };
          const key = getAccountDeactivatedKey(error);
          if (key) {
            setDeactivatedKey(key);
            setVerifying(false);
            return;
          }
          if (searchParams.get("role") === "agent") {
            router.push(`${ROUTES.registerOrganizationComplete(lang)}?token=${encodeURIComponent(token)}`);
            return;
          }
          if (searchParams.get("role") === "volunteer") {
            router.push(`${ROUTES.registerVolunteerComplete(lang)}?token=${encodeURIComponent(token)}`);
            return;
          }
          goToLogin();
          return;
        }
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        const { hasVolunteerProfile, setPassword, resetToken } = (await res
          .json()
          .catch(() => ({}))) as Partial<ApiUserVerifyEmail>;
        setVerified(true);

        const proceed = (path: string | null) => {
          if (setPassword && resetToken) {
            const nextParam = path ? `&next=${encodeURIComponent(path)}` : "";
            router.push(`/${lang}/reset-password?token=${encodeURIComponent(resetToken)}${nextParam}`);
          } else if (path) {
            router.push(path);
          } else {
            goToLogin();
          }
        };

        if (hasVolunteerProfile) {
          proceed(null);
          return;
        }
        const roleFromUrl = searchParams.get("role");
        const pendingRole = getCookie("n4d_pending_role");
        if (roleFromUrl === "agent" || pendingRole === "agent") {
          document.cookie = "n4d_pending_role=; path=/; max-age=0";
          proceed(`${ROUTES.registerOrganizationComplete(lang)}?token=${encodeURIComponent(token)}`);
        } else if (roleFromUrl === "volunteer") {
          proceed(`${ROUTES.registerVolunteerComplete(lang)}?token=${encodeURIComponent(token)}`);
        } else {
          proceed(ROUTES.dashboard(lang));
        }
      })
      .catch(() => {
        setVerifying(false);
      });
  }, [token, lang, router, searchParams]);

  return (
    <div>
      <h1>Email Verification</h1>
      {verifying ? (
        "Verifying..."
      ) : (
        <p>
          {deactivatedKey
            ? t(deactivatedKey, { email: EMAILS.contact })
            : verified
              ? "Redirecting…"
              : "Verification failed. Please try again."}
        </p>
      )}
    </div>
  );
}
