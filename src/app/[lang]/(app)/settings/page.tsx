"use client";
import CenteredWrapper from "@/components/core/common/CenteredWrapper";
import { Button } from "@/components/core/button";
import { MultipleProfilesController } from "@/components/Dashboard/Profile/MultipleProfilesController";
import ProfileLayout from "@/components/Dashboard/Profile/ProfileLayout";
import { DashboardLayout } from "@/components/Layout";
import { Paragraph } from "@/components/styled/text";
import { useGetCurrentAgent } from "@/hooks/useGetCurrentAgent";
import { apiPathAgentRegister, apiPathVolunteerRegisterLink } from "@/config/constants";
import { useMutationQuery } from "@/hooks/useMutationQuery";
import { UserRole } from "need4deed-sdk";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";

const ProfileStateContainer = styled(CenteredWrapper)`
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: auto;
  min-height: 60dvh;
  padding: var(--spacing-32) var(--spacing-16);
  text-align: center;

  p {
    max-width: 100%;
    overflow-wrap: anywhere;
  }
`;

const ProfileState = ({ children }: { children: React.ReactNode }) => (
  <DashboardLayout background="var(--layout-static-page-background-default)">
    <ProfileStateContainer>{children}</ProfileStateContainer>
  </DashboardLayout>
);

const SetupPrompt = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-16);
`;

const FinishSetup = ({ linkPath, messageKey }: { linkPath: string; messageKey: string }) => {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const { mutate: sendLink, isPending } = useMutationQuery<undefined, unknown>({
    apiPath: linkPath,
    method: "post",
    onSuccessCallback: () => setSent(true),
  });
  return (
    <ProfileState>
      <SetupPrompt>
        <Paragraph>{t(sent ? "dashboard.profile.setupLinkSent" : messageKey)}</Paragraph>
        {!sent && (
          <Button text={t("dashboard.profile.finishSetup")} onClick={() => sendLink(undefined)} disabled={isPending} />
        )}
      </SetupPrompt>
    </ProfileState>
  );
};

export default function DashboardProfilePage() {
  const { t } = useTranslation();
  const { agentId, agentIds, traegerId, volunteerId, userRole, isLoading } = useGetCurrentAgent();

  if (isLoading) {
    return (
      <ProfileState>
        <Paragraph>{t("dashboard.profile.loading")}</Paragraph>
      </ProfileState>
    );
  }

  if (userRole === UserRole.VOLUNTEER && !volunteerId) {
    return <FinishSetup linkPath={apiPathVolunteerRegisterLink} messageKey="dashboard.profile.notVolProfSetUp" />;
  }

  if (!agentId && agentIds.length === 0 && !volunteerId) {
    return userRole === UserRole.AGENT ? (
      <FinishSetup linkPath={`${apiPathAgentRegister}/link`} messageKey="dashboard.profile.notSetUp" />
    ) : (
      <ProfileState>
        <Paragraph>{t("dashboard.profile.notSetUp")}</Paragraph>
      </ProfileState>
    );
  }

  if (volunteerId) {
    return <ProfileLayout entityId={String(volunteerId)} entityType={"volunteer"} />;
  }

  if (agentIds.length > 1) {
    return <MultipleProfilesController agentIds={agentIds} showList={Boolean(traegerId)} />;
  }

  if (agentId) {
    return <ProfileLayout entityId={String(agentId)} entityType={"agent"} />;
  }

  return (
    <ProfileState>
      <Paragraph>{t("dashboard.profile.notSetUp")}</Paragraph>
    </ProfileState>
  );
}
