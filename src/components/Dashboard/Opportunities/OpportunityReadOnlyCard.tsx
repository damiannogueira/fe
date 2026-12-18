import { ROUTES } from "@/constants/routes";
import { ApiVolunteerOpportunityGetList, LangPurpose, OptionItem, ProfileVolunteeringType } from "need4deed-sdk";
import { useTranslation } from "react-i18next";
import { Paragraph } from "@/components/styled/text";
import CardDetail from "../Volunteers/CardDetail";
import { CardParagraph } from "../Volunteers/VolunteerCard";
import { IconName } from "../Volunteers/icon";
import {
  getMatchStatusDisplay,
  matchStatusColorMap,
  matchStatusIconMap,
  volunteerTypeIconMap,
} from "./OpportunityCard.helpers";
import { Card, LanguageRow, StatusDiv, StatusTagsDiv, TagDiv, TitleParagraph } from "./styles";
import { getDistrictTitle } from "./helpers";
import Link from "next/link";
import { formatLocation } from "@/utils/helpers";
import { formatLanguagesByPurpose } from "../Profile/sections/OpportunityDetails/formatters";

type Props = {
  opportunity: ApiVolunteerOpportunityGetList;
  volunteerId?: string;
  activitiesList?: OptionItem[];
  districtsList?: OptionItem[];
};

export function OpportunityReadOnlyCard({ opportunity, districtsList }: Props) {
  const { t, i18n } = useTranslation();

  const { id, title, volunteerType, district, languages, statusMatch, noMatchFound } =
    opportunity as ApiVolunteerOpportunityGetList & {
      accompanyingDetails?: { appointmentDate?: string; appointmentTime?: string };
      statusMatch?: string;
      district?: { id: number };
    };

  const matchStatus = getMatchStatusDisplay(statusMatch, noMatchFound);
  const mainCommunication = formatLanguagesByPurpose(languages, LangPurpose.GENERAL, t, false);
  const recipientLanguage = formatLanguagesByPurpose(
    languages,
    [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION],
    t,
    false,
  );

  const districtTitle = getDistrictTitle(district, districtsList);
  const location = formatLocation(opportunity.postcode, districtTitle);

  const profileUrl = id ? ROUTES.opportunityDetail(i18n.language, Number(id)) : "";

  return (
    <Card as={Link} data-testid="opportunity-card" href={profileUrl}>
      <StatusTagsDiv>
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

      <CardDetail header={t("dashboard.opportunities.district")} iconName={IconName.MapPin}>
        {location && <CardParagraph text={location} />}
      </CardDetail>
    </Card>
  );
}
