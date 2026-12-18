"use client";

import { ROUTES } from "@/constants/routes";
import type { ApiVolunteerOpportunityGetList, OptionItem } from "need4deed-sdk";
import { LangPurpose, ProfileVolunteeringType } from "need4deed-sdk";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ClickableRow, TableCell, TruncatedText, WrappedText } from "@/components/core/common/Table";
import { OPPORTUNITY_COL_WIDTHS } from "./opportunitiesTableColumns";
import { abbreviateDistrict, formatAccompanyingDate, formatSchedule, getDistrictTitle } from "./helpers";
import { MatchedBadge } from "./styles";
import { getMatchStatusDisplay, OpportunityMatchStatusType } from "./OpportunityCard.helpers";
import { formatLocation } from "@/utils/helpers";
import type { ApiOpportunityAccompanyingDetails } from "need4deed-sdk";
import { formatLanguagesByPurpose } from "../Profile/sections/OpportunityDetails/formatters";

type ExtendedOpportunity = ApiVolunteerOpportunityGetList & {
  statusMatch?: string;
  accompanyingDetails?: ApiOpportunityAccompanyingDetails & {
    appointmentPostcode?: string;
    appointmentDistrict?: { title: Record<string, string> };
  };
  agentTitle?: string;
  numberOfVolunteers?: number;
};

interface TableRowProps {
  opportunity: ApiVolunteerOpportunityGetList;
  isLast: boolean;
  districtsList?: OptionItem[];
  volunteerId?: string;
}

export function OpportunityTableRow({ opportunity, isLast, districtsList, volunteerId }: TableRowProps) {
  const { t, i18n } = useTranslation();

  const ext = opportunity as ExtendedOpportunity;
  const { id, title, volunteerType, languages, availability, district, volunteerNames } = opportunity;
  const { statusMatch, noMatchFound, accompanyingDetails, agentTitle, numberOfVolunteers } = ext;

  const districtTitle = getDistrictTitle(district, districtsList);
  const districtText =
    formatLocation(opportunity.postcode, districtTitle ? abbreviateDistrict(districtTitle) : null) || "—";
  const isAccompanying = volunteerType === ProfileVolunteeringType.ACCOMPANYING;
  const eventDate = volunteerType === ProfileVolunteeringType.EVENTS ? formatAccompanyingDate(opportunity) : null;
  const scheduleText = isAccompanying
    ? formatAccompanyingDate(accompanyingDetails)
    : eventDate
      ? eventDate
      : availability?.length
        ? formatSchedule(availability, t)
        : null;

  const displayLanguages = formatLanguagesByPurpose(
    languages,
    [LangPurpose.GENERAL, LangPurpose.RECIPIENT, LangPurpose.TRANSLATION],
    t,
    false,
  );
  const matchStatus = getMatchStatusDisplay(statusMatch, noMatchFound);
  const isMatched = matchStatus === OpportunityMatchStatusType.MATCHED;
  const statusLabel = matchStatus ? t(`dashboard.opportunities.matchStatus.${matchStatus}`) : "—";
  const firstNames = (volunteerNames ?? []).map((name) => name.split(" ")[0]).filter(Boolean);
  const firstName = firstNames[0] ?? "";
  const otherVolunteersCount = numberOfVolunteers && numberOfVolunteers > 1 ? numberOfVolunteers - 1 : 0;
  const matchedNames = firstName && otherVolunteersCount ? `${firstName} +${otherVolunteersCount}` : firstName;

  const params = volunteerId ? `?volunteer=${volunteerId}` : "";
  const profileUrl = id ? `${ROUTES.opportunityDetail(i18n.language, Number(id))}${params}` : "";

  return (
    <ClickableRow as={Link} href={profileUrl} $isLast={isLast} data-testid={`opportunity-row-${id}`}>
      <TableCell $width={OPPORTUNITY_COL_WIDTHS.title} data-testid={`opportunity-title-${id}`}>
        <WrappedText>{title}</WrappedText>
      </TableCell>
      <TableCell $width={OPPORTUNITY_COL_WIDTHS.schedule} data-testid={`opportunity-schedule-${id}`}>
        <WrappedText>{scheduleText || "—"}</WrappedText>
      </TableCell>
      <TableCell $noWrap $width={OPPORTUNITY_COL_WIDTHS.statusMatch} data-testid={`opportunity-status-match-${id}`}>
        {isMatched ? <MatchedBadge>{statusLabel}</MatchedBadge> : <TruncatedText>{statusLabel}</TruncatedText>}
      </TableCell>
      <TableCell $noWrap $width={OPPORTUNITY_COL_WIDTHS.languages} data-testid={`opportunity-languages-${id}`}>
        <TruncatedText>{displayLanguages || "—"}</TruncatedText>
      </TableCell>
      <TableCell $noWrap $width={OPPORTUNITY_COL_WIDTHS.district} data-testid={`opportunity-district-${id}`}>
        <TruncatedText>{districtText}</TruncatedText>
      </TableCell>
      <TableCell
        $width={OPPORTUNITY_COL_WIDTHS.numberOfVolunteers}
        data-testid={`opportunity-number-of-volunteers-${id}`}
      >
        <WrappedText>
          {isMatched ? matchedNames || numberOfVolunteers?.toString() || "—" : (numberOfVolunteers ?? "—")}
        </WrappedText>
      </TableCell>
      <TableCell $noWrap $width={OPPORTUNITY_COL_WIDTHS.agentTitle} data-testid={`opportunity-agent-${id}`}>
        <TruncatedText>{agentTitle || "—"}</TruncatedText>
      </TableCell>
    </ClickableRow>
  );
}
