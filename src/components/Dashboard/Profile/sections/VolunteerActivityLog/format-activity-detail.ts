import { TFunction } from "i18next";
import { ApiVolunteerAuditLogGet } from "need4deed-sdk";

export const matchStatusLabel = (t: TFunction) => (status: string) =>
  t(`dashboard.volunteerProfile.opportunitiesSec.tabs.${status}`, { defaultValue: status });

export function formatActivityDetail(
  { detail, match }: Pick<ApiVolunteerAuditLogGet, "detail" | "match">,
  t: TFunction,
): string {
  const title = match?.opportunityTitle || (match?.opportunityId === undefined ? undefined : `#${match.opportunityId}`);
  if (!match || title === undefined) {
    return detail;
  }

  const label = matchStatusLabel(t);

  switch (match.kind) {
    case "linked": {
      const linked = match.to
        ? t("dashboard.volunteerActivityLog.linkedAs", { title, status: label(match.to) })
        : t("dashboard.volunteerActivityLog.linked", { title });
      return match.imported ? t("dashboard.volunteerActivityLog.imported", { entry: linked }) : linked;
    }
    case "removed":
      return t("dashboard.volunteerActivityLog.removed", { title, from: label(match.from) });
    case "status-changed":
      return match.from
        ? t("dashboard.volunteerActivityLog.statusChangedFrom", { title, from: label(match.from), to: label(match.to) })
        : t("dashboard.volunteerActivityLog.statusChanged", { title, to: label(match.to) });
  }
  return detail;
}
