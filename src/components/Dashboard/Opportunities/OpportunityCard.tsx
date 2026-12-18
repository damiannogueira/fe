import { ROUTES } from "@/constants/routes";
import { ApiVolunteerOpportunityGetList, LangPurpose, OptionItem, ProfileVolunteeringType } from "need4deed-sdk";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Tags } from "@/components/core/common";
import { Paragraph } from "@/components/styled/text";
import CardDetail from "../Volunteers/CardDetail";
import { CardParagraph } from "../Volunteers/VolunteerCard";
import { IconName } from "../Volunteers/icon";
import { formatAccompanyingDate, getActivityTitles, getDistrictTitle } from "./helpers";
import {
  getMatchStatusDisplay,
  matchStatusColorMap,
  matchStatusIconMap,
  statusColorMap,
  statusIconMap,
  volunteerTypeIconMap,
} from "./OpportunityCard.helpers";
import { formatLocation } from "@/utils/helpers";
import { formatAvailability } from "../Profile/sections/VolunteerProfile/formatters";
import { Card, LanguageRow, StatusDiv, StatusTagsDiv, TagDiv, TitleParagraph } from "./styles";
import { formatLanguagesByPurpose } from "../Profile/sections/OpportunityDetails/formatters";

type Props = {
  opportunity: ApiVolunteerOpportunityGetList;
  volunteerId?: string;
  activitiesList?: OptionItem[];
  districtsList?: OptionItem[];
};

export function OpportunityCard({ opportunity, volunteerId, activitiesList, districtsList }: Props) {
  const { t, i18n } = useTranslation();

  const {
    id,
    title,
    volunteerType,
    statusOpportunity,
    languages,
    activities,
    availability,
    accompanyingDetails,
    statusMatch,
    noMatchFound,
    district,
    agentTitle,
  } = opportunity as ApiVolunteerOpportunityGetList & {
    accompanyingDetails?: { appointmentDate?: string; appointmentTime?: string };
    statusMatch?: string;
    district?: { id: number };
    agentTitle?: string;
  };

  const matchStatus = getMatchStatusDisplay(statusMatch, noMatchFound);
  const mainCommunication = formatLanguagesByPurpose(languages, LangPurpose.GENERAL, t, false);
  const recipientLanguage = formatLanguagesByPurpose(
    languages,
    [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION],
    t,
    false,
  );
  const activityTitles = getActivityTitles(activities, activitiesList);
  const districtTitle = getDistrictTitle(district, districtsList);
  const location = formatLocation(opportunity.postcode, districtTitle);

  const isAccompanying = volunteerType === ProfileVolunteeringType.ACCOMPANYING;
  const eventDate = volunteerType === ProfileVolunteeringType.EVENTS ? formatAccompanyingDate(opportunity) : null;
  const scheduleText = isAccompanying
    ? formatAccompanyingDate(accompanyingDetails)
    : eventDate
      ? eventDate
      : availability?.length > 0
        ? formatAvailability(availability, t)
        : null;

  const params = volunteerId ? `?volunteer=${volunteerId}` : "";
  const profileUrl = id ? `${ROUTES.opportunityDetail(i18n.language, Number(id))}${params}` : "";

  return (
    <Card as={Link} href={profileUrl} data-testid="opportunity-card">
      <StatusTagsDiv>
        {statusOpportunity && (
          <StatusDiv>
            {statusIconMap[statusOpportunity]}
            <Paragraph
              fontWeight="var(--dashboard-volunteers-card-status-fontWeight)"
              fontSize="var(--dashboard-volunteers-card-status-fontSize)"
              lineheight="var(--dashboard-volunteers-card-status-lineHeight)"
              color={statusColorMap[statusOpportunity]}
            >
              {t(`dashboard.opportunities.status.${statusOpportunity}`)}
            </Paragraph>
          </StatusDiv>
        )}
        {matchStatus && (
          <StatusDiv>
            {matchStatusIconMap[matchStatus]}
            <Paragraph
              fontWeight="var(--dashboard-volunteers-card-status-fontWeight)"
              fontSize="var(--dashboard-volunteers-card-status-fontSize)"
              lineheight="var(--dashboard-volunteers-card-status-lineHeight)"
              color={matchStatusColorMap[matchStatus]}
            >
              {t(`dashboard.opportunities.matchStatus.${matchStatus}`)}
            </Paragraph>
          </StatusDiv>
        )}
        {volunteerType && (
          <TagDiv>
            <Paragraph
              fontWeight="var(--dashboard-volunteers-card-tag-fontWeight)"
              fontSize="var(--dashboard-volunteers-card-status-fontSize)"
              lineheight="var(--dashboard-volunteers-card-tag-lineHeight)"
            >
              {t(`dashboard.opportunities.type.${volunteerType}`)}
            </Paragraph>
            {volunteerTypeIconMap[volunteerType as ProfileVolunteeringType]}
          </TagDiv>
        )}
      </StatusTagsDiv>

      <TitleParagraph>{title}</TitleParagraph>

      <CardDetail header={t("dashboard.volunteers.languages")} iconName={IconName.Translate}>
        {mainCommunication && (
          <LanguageRow>
            <CardParagraph text={`${t("dashboard.opportunities.card.mainCommunication")}:`} isBold />
            <CardParagraph text={mainCommunication} />
          </LanguageRow>
        )}
        {recipientLanguage && (
          <LanguageRow>
            <CardParagraph text={`${t("dashboard.opportunities.card.residentsSpeak")}:`} isBold />
            <CardParagraph text={recipientLanguage} />
          </LanguageRow>
        )}
      </CardDetail>

      {activityTitles.length > 0 &&
        (isAccompanying ? (
          <CardDetail header={t("dashboard.opportunities.type.accompanying")} iconName={IconName.PersonSimpleWalk}>
            <CardParagraph text={activityTitles.join(", ")} />
          </CardDetail>
        ) : (
          <CardDetail header={t("dashboard.volunteers.activities")} iconName={IconName.ShootingStar}>
            <Tags tags={activityTitles} max={2} />
          </CardDetail>
        ))}

      <CardDetail
        header={t(
          isAccompanying || eventDate
            ? "dashboard.opportunities.dateOfAppointment"
            : "dashboard.opportunities.card.schedule",
        )}
        iconName={IconName.CalendarDots}
      >
        {scheduleText && <CardParagraph text={scheduleText} />}
      </CardDetail>

      <CardDetail header={t("dashboard.opportunities.district")} iconName={IconName.MapPin}>
        {location && <CardParagraph text={location} />}
      </CardDetail>

      {agentTitle && (
        <CardDetail header={t("dashboard.opportunities.table.agentName")} iconName={IconName.Buildings}>
          <CardParagraph text={agentTitle} />
        </CardDetail>
      )}
    </Card>
  );
}
