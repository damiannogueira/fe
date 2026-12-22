import { TFunction } from "i18next";
import { ApiOpportunityAuditLogGet } from "need4deed-sdk";
import { matchStatusLabel } from "./format-activity-detail";

export function formatOpportunityActivityDetail(
  { detail, match }: Pick<ApiOpportunityAuditLogGet, "detail" | "match">,
  t: TFunction,
): string {
  if (!match) {
    return detail;
  }

  const label = matchStatusLabel(t);
  const volunteer =
    match.volunteerId === undefined
      ? t("dashboard.opportunities.otherNgoVolunteer")
      : t("dashboard.opportunityActivityLog.volunteer", { id: match.volunteerId });

  switch (match.kind) {
    case "linked":
      return match.to
        ? t("dashboard.opportunityActivityLog.linkedAs", { volunteer, status: label(match.to) })
        : t("dashboard.opportunityActivityLog.linked", { volunteer });
    case "removed":
      return t("dashboard.opportunityActivityLog.removed", { volunteer, from: label(match.from) });
    case "status-changed":
      return match.from
        ? t("dashboard.opportunityActivityLog.statusChangedFrom", {
            volunteer,
            from: label(match.from),
            to: label(match.to),
          })
        : t("dashboard.opportunityActivityLog.statusChanged", { volunteer, to: label(match.to) });
  }
  return detail;
}
