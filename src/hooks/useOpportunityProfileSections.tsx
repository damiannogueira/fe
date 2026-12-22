import { ROUTES } from "@/constants/routes";
import { SectionCardProps } from "@/components/Dashboard/Profile/common/SectionCard";
import { AccompanyingDetails } from "@/components/Dashboard/Profile/sections/AccompanyingDetails";
import { isAccompanyingType } from "@/components/Dashboard/Profile/sections/AccompanyingDetails/helpers";
import { Comments } from "@/components/Dashboard/Profile/sections/Comments";
import { ContactDetails } from "@/components/Dashboard/Profile/sections/ContactDetails";
import { OpportunityDetails } from "@/components/Dashboard/Profile/sections/OpportunityDetails";
import { OpportunityFeedback } from "@/components/Dashboard/Profile/sections/OpportunityFeedback";
import {
  ActivityLogTable,
  formatOpportunityActivityDetail,
} from "@/components/Dashboard/Profile/sections/VolunteerActivityLog";
import { shouldLoadFeedback } from "@/components/Dashboard/Profile/sections/OpportunityFeedback/helpers";
import { useGetCurrentAgent } from "@/hooks/useGetCurrentAgent";
import { useOpportunityFeedback } from "@/hooks/useOpportunityFeedback";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { OpportunityTranslations } from "@/components/Dashboard/Profile/sections/opportunity-translations/opportunity-translations";
import { OpportunityVolunteers } from "@/components/Dashboard/Profile/sections/OpportunityVolunteers";
import { RecommendedVolunteers } from "@/components/Dashboard/Profile/sections/RecommendedMatches";
import { SuggestDialog } from "@/components/Dashboard/Profile/sections/OpportunityVolunteers/SuggestDialog";
import { ProfileHeader } from "@/components/Dashboard/Profile/sections/ProfileHeader";
import { RefugeeAccommodationCentre } from "@/components/Dashboard/Profile/sections/RefugeeAccommodationCentre";
import { ConfirmationDialog } from "@/components/core/common/ConfirmationDialog";
import { DangerZoneButtonRow } from "@/components/Dashboard/Profile/sections/shared/DangerZoneButtonRow";
import { EditableSectionRef } from "@/components/Dashboard/Profile/sections/shared/types";
import { IconName } from "@/components/Dashboard/Profile/types";
import { useDeleteOpportunity } from "@/hooks/useDeleteOpportunity";
import { useGetVolunteer } from "@/hooks/useGetVolunteer";
import { useSuggestVolunteerOpportunity } from "@/hooks/useSuggestVolunteerOpportunity";
import { AgentEngagementStatusType, ApiOpportunityGet, OpportunityVolunteerStatusType } from "need4deed-sdk";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "./useAuth";
import { useGetVolunteerOpportunityLinked } from "./useGetVolunteerOpportunityLinked";
import { useGetOpportunityActivityLog } from "./useGetVolunteerActivityLog";

const CLOSING_STATUSES: OpportunityVolunteerStatusType[] = [
  OpportunityVolunteerStatusType.MATCHED,
  OpportunityVolunteerStatusType.ACTIVE,
  OpportunityVolunteerStatusType.PAST,
];

export const useOpportunityProfileSections = (opportunity: ApiOpportunityGet | undefined) => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthorized, isOwnProfile, isUserLoaded, isAgent } = useAuth({ agentId: opportunity?.agent?.id });
  const currentUser = useCurrentUser();
  const { currentAgents } = useGetCurrentAgent();
  const isOwnNgoInactive =
    !isAuthorized &&
    currentAgents.find((agent) => agent?.id === opportunity?.agent?.id)?.statusEngagement ===
      AgentEngagementStatusType.INACTIVE;
  const { isLoaded: isFeedbackLoaded } = useOpportunityFeedback(
    Number(opportunity?.id),
    isUserLoaded &&
      Boolean(opportunity?.id) &&
      shouldLoadFeedback({
        isStaff: isAuthorized,
        role: currentUser?.role,
        myMatchStatus: opportunity?.myMatchStatus,
      }),
  );
  const hasEditingRights = isAuthorized || isOwnProfile;

  const opportunityContactDetailsRef = useRef<EditableSectionRef>(null);
  const accompanyingDetailsRef = useRef<EditableSectionRef>(null);
  const opportunityDetailsRef = useRef<EditableSectionRef>(null);
  const locationRef = useRef<EditableSectionRef>(null);
  const [isLocationEditing, setIsLocationEditing] = useState(false);

  const [isOppDetailsEditing, setIsOppDetailsEditing] = useState(false);
  const [isContactEditing, setIsContactEditing] = useState(false);
  const [isAccompanyingEditing, setIsAccompanyingEditing] = useState(false);
  const [isSuggestDialogOpen, setIsSuggestDialogOpen] = useState(false);

  const handleOppDetailsEditingChange = useCallback((editing: boolean) => setIsOppDetailsEditing(editing), []);
  const handleContactEditingChange = useCallback((editing: boolean) => setIsContactEditing(editing), []);
  const handleAccompanyingEditingChange = useCallback((editing: boolean) => setIsAccompanyingEditing(editing), []);

  const volunteerId = searchParams.get("volunteer") ?? undefined;
  const volunteer = useGetVolunteer(volunteerId);
  const { data: linkedVolunteers, isAlreadyMatched } = useGetVolunteerOpportunityLinked(opportunity?.id ?? 0, {
    volunteerId,
    enabled: hasEditingRights,
  });
  const activityLog = useGetOpportunityActivityLog(Number(opportunity?.id ?? 0), hasEditingRights && !!opportunity?.id);

  const { mutate: suggestMutate, isPending: isSuggesting } = useSuggestVolunteerOpportunity(() => {
    setIsSuggestDialogOpen(false);
    if (volunteerId) router.push(ROUTES.volunteerDetail(i18n.language, parseInt(volunteerId)));
  }, ["volunteer-opportunities", String(volunteerId)]);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { mutate: deleteMutate, isPending: isDeleting } = useDeleteOpportunity(opportunity?.id ?? 0, () => {
    router.replace(isAuthorized ? ROUTES.opportunities(i18n.language) : ROUTES.dashboard(i18n.language));
  });

  if (!opportunity) return null;

  const commentsCount = opportunity.comments.length;
  const isAccompanying = isAccompanyingType(opportunity.volunteerType);

  const handleSuggestConfirm = (emailNote: string) => {
    if (!volunteerId) return;
    suggestMutate({
      opportunityId: Number(opportunity.id),
      volunteerId: Number(volunteerId),
      status: OpportunityVolunteerStatusType.PENDING,
      emailNote,
    });
  };

  const sections: SectionCardProps[] = [
    {
      iconName: IconName.Wrench,
      title: t("dashboard.opportunityProfile.opportunityDetails.title"),
      ...(!isOppDetailsEditing &&
        hasEditingRights && {
          headerButtonName: t("dashboard.opportunityProfile.editButtonName"),
          onHeaderButtonClick: () => opportunityDetailsRef.current?.handleEditClick(),
        }),
      subComponent: (
        <>
          <OpportunityDetails
            ref={opportunityDetailsRef}
            opportunity={opportunity}
            onEditingChange={handleOppDetailsEditingChange}
          />
          {isAuthorized && (
            <div hidden={isOppDetailsEditing}>
              <OpportunityTranslations opportunityId={opportunity.id} />
            </div>
          )}
        </>
      ),
    },
    {
      iconName: IconName.House,
      title: t("dashboard.opportunityProfile.racTitle"),
      ...(hasEditingRights &&
        !isAccompanying &&
        !isLocationEditing && {
          headerButtonName: t("dashboard.opportunityProfile.editButtonName"),
          onHeaderButtonClick: () => locationRef.current?.handleEditClick(),
        }),
      subComponent: (
        <RefugeeAccommodationCentre
          ref={locationRef}
          opportunity={opportunity}
          onEditingChange={setIsLocationEditing}
        />
      ),
    },
  ];

  if (hasEditingRights) {
    sections.push(
      {
        iconName: IconName.ChatsCircle,
        title: t("dashboard.opportunityProfile.contactDetailsTitle"),
        ...(!isContactEditing &&
          Boolean(opportunity.contact?.id) && {
            headerButtonName: t("dashboard.opportunityProfile.editButtonName"),
            onHeaderButtonClick: () => opportunityContactDetailsRef.current?.handleEditClick(),
          }),
        subComponent: (
          <ContactDetails
            ref={opportunityContactDetailsRef}
            opportunity={opportunity}
            onEditingChange={handleContactEditingChange}
          />
        ),
      },
      ...(isAccompanying
        ? [
            {
              iconName: IconName.Users,
              title: t("dashboard.opportunityProfile.accompanyingDetailsTitle"),
              ...(!isAccompanyingEditing && {
                headerButtonName: t("dashboard.opportunityProfile.editButtonName"),
                onHeaderButtonClick: () => accompanyingDetailsRef.current?.handleEditClick?.(),
              }),
              subComponent: (
                <AccompanyingDetails
                  ref={accompanyingDetailsRef}
                  opportunity={opportunity}
                  onEditingChange={handleAccompanyingEditingChange}
                />
              ),
            },
          ]
        : []),
      {
        iconName: IconName.UsersThree,
        title: t("dashboard.opportunityProfile.volunteersSec.title"),
        ...(isAuthorized &&
          isAlreadyMatched === false && {
            headerButtonName: volunteerId
              ? t("dashboard.opportunityProfile.volunteersSec.suggestButtonName")
              : t("dashboard.opportunityProfile.volunteersSec.findVolunteers"),
            onHeaderButtonClick: volunteerId
              ? () => setIsSuggestDialogOpen(true)
              : () => router.push(`${ROUTES.volunteers(i18n.language)}?opportunity=${opportunity.id}`),
          }),
        subComponent: (
          <>
            <OpportunityVolunteers
              opportunityId={opportunity.id}
              hasEditingRights={hasEditingRights}
              isStaff={isAuthorized}
              isUserLoaded={isUserLoaded}
            />
            {isUserLoaded && (
              <RecommendedVolunteers
                opportunityId={opportunity.id}
                opportunityTitle={opportunity.title}
                canSuggest={isAuthorized}
              />
            )}
            {isSuggestDialogOpen && (
              <SuggestDialog
                opportunityName={opportunity.title}
                volunteerName={volunteer?.name}
                onCancel={() => setIsSuggestDialogOpen(false)}
                onConfirm={handleSuggestConfirm}
                isPending={isSuggesting}
              />
            )}
          </>
        ),
      },
    );
  }

  if (isAuthorized || isFeedbackLoaded) {
    sections.push({
      iconName: IconName.ChatsTeardrop,
      title: t("dashboard.opportunityFeedback.title"),
      subComponent: <OpportunityFeedback opportunityId={Number(opportunity.id)} canWrite={!isOwnNgoInactive} />,
    });
  }

  if (hasEditingRights) {
    sections.push({
      iconName: IconName.ChartLine,
      title: t("dashboard.volunteerProfile.activityLog"),
      subComponent: <ActivityLogTable activities={activityLog} formatDetail={formatOpportunityActivityDetail} />,
    });
  }

  if (isAgent && isOwnProfile) {
    sections.push({
      iconName: IconName.ShootingStar,
      title: t("dashboard.opportunityProfile.duplicateOpportunity"),
      headerButtonName: t("dashboard.opportunityProfile.duplicateOpportunity"),
      onHeaderButtonClick: () =>
        router.push(`${ROUTES.newOpportunity(i18n.language)}?duplicateOpportunityId=${opportunity.id}`),
    });
  }

  if (isAuthorized) {
    sections.push({
      iconName: IconName.ChatCircleDots,
      title: `${t("dashboard.volunteerProfile.coordinatorComments")} • ${commentsCount}`,
      subComponent: <Comments opportunity={opportunity} />,
    });
  }

  if (isAuthorized || (isAgent && isOwnProfile && !isOwnNgoInactive)) {
    const willClose =
      !isAuthorized && Boolean(linkedVolunteers?.some(({ status }) => CLOSING_STATUSES.includes(status)));
    sections.push({
      iconName: IconName.Trash,
      title: t("dashboard.opportunityProfile.dangerZone.title"),
      subComponent: (
        <>
          <DangerZoneButtonRow
            deleteButtonText={t("dashboard.opportunityProfile.dangerZone.deleteButton")}
            onDeleteClick={() => setIsDeleteDialogOpen(true)}
            deleteDisabled={isDeleting}
            {...(isAuthorized && {
              transferButtonText: t("dashboard.opportunityProfile.dangerZone.transferButton"),
              onTransferClick: () =>
                router.push(`${ROUTES.organizations(i18n.language)}?transferOpportunity=${opportunity.id}`),
            })}
          />
          {isDeleteDialogOpen && (
            <ConfirmationDialog
              title={t("dashboard.opportunityProfile.dangerZone.confirmTitle")}
              message={t(
                willClose
                  ? "dashboard.opportunityProfile.dangerZone.confirmCloseMessage"
                  : "dashboard.opportunityProfile.dangerZone.confirmMessage",
                { name: opportunity.title },
              )}
              confirmText={t("dashboard.opportunityProfile.dangerZone.deleteButton")}
              onCancel={() => setIsDeleteDialogOpen(false)}
              onConfirm={() => deleteMutate(undefined)}
            />
          )}
        </>
      ),
    });
  }

  return {
    sections,
    heading: t("dashboard.opportunityProfile.opportunityProfile"),
    header: <ProfileHeader opportunity={opportunity} />,
  };
};
