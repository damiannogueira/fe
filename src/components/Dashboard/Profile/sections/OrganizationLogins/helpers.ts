import { EMPTY_PLACEHOLDER_VALUE } from "@/config/constants";
import axios from "axios";
import { AgentRoleType } from "need4deed-sdk";

export type AddOrganizationMemberErrorReason = "noNgoLogin" | "alreadyMember";

export const ORGANIZATION_LOGIN_ROLES = Object.values(AgentRoleType) as AgentRoleType[];

export function getAddOrganizationMemberErrorReason(error: unknown): AddOrganizationMemberErrorReason | undefined {
  if (!axios.isAxiosError(error)) return undefined;

  const status = error.response?.status;
  const data = error.response?.data as { message?: string } | undefined;
  const message = typeof data === "object" && data !== null ? data.message : undefined;

  if (status === 404 && !message?.startsWith("Organization ")) {
    return "noNgoLogin";
  }

  if (status === 409) {
    return "alreadyMember";
  }

  return undefined;
}

export function formatOrganizationLoginName(
  firstName?: string | null,
  lastName?: string | null,
  fallback?: string | null,
): string {
  const fullName = [firstName, lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");

  return fullName || fallback?.trim() || EMPTY_PLACEHOLDER_VALUE;
}
