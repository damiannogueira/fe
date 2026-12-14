"use client";

import {
  ActionCell,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  WrappedText,
} from "@/components/core/common/Table";
import { ActionButtonWithTooltip } from "@/components/Dashboard/common/ActionButtonWithTooltip";
import { DashboardListLoading } from "@/components/Dashboard/common/DashboardListLoading";
import { Paragraph } from "@/components/styled/text";
import { EMPTY_PLACEHOLDER_VALUE } from "@/config/constants";
import { useOrganizationMembers } from "@/hooks/useOrganizationMembers";
import { TrashIcon } from "@phosphor-icons/react";
import { ApiOrganizationMemberListItem, ApiOrganizationMemberPost } from "need4deed-sdk";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useEnumTranslation } from "../ContactDetails/shared";
import { SectionEmptyState, SectionWrapper } from "../shared/styles";
import { AddOrganizationLoginForm } from "./AddOrganizationLoginForm";
import { AddOrganizationMemberErrorReason, formatOrganizationLoginName, ORGANIZATION_LOGIN_ROLES } from "./helpers";
import { RemoveOrganizationLoginDialog } from "./RemoveOrganizationLoginDialog";
import { MemberTableContainer, TableScrollWrapper } from "./styles";

type Props = {
  organizationId: number;
};

export const OrganizationLogins = ({ organizationId }: Props) => {
  const { t } = useTranslation();
  const [addErrorReason, setAddErrorReason] = useState<AddOrganizationMemberErrorReason | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<ApiOrganizationMemberListItem | null>(null);
  const { toLabel } = useEnumTranslation(ORGANIZATION_LOGIN_ROLES, "dashboard.agentProfile.contactDetails.roles");

  const { members, isLoading, isError, addMember, isAdding, removeMember, isRemoving } = useOrganizationMembers(
    organizationId,
    setAddErrorReason,
  );

  const serverErrorMessage = addErrorReason
    ? t(`dashboard.organizationProfile.logins.errors.${addErrorReason}`)
    : undefined;

  const handleSubmitMember = (payload: ApiOrganizationMemberPost, onSuccess: () => void) => {
    addMember(payload, {
      onSuccess: () => {
        setAddErrorReason(null);
        onSuccess();
      },
    });
  };

  const handleConfirmRemove = () => {
    if (!memberToRemove) return;
    removeMember(
      { personId: memberToRemove.personId, role: memberToRemove.role },
      { onSettled: () => setMemberToRemove(null) },
    );
  };

  return (
    <SectionWrapper data-testid="organization-logins-section">
      <Paragraph color="var(--color-grey-500)">{t("dashboard.organizationProfile.logins.helper")}</Paragraph>

      <AddOrganizationLoginForm
        isAdding={isAdding}
        serverErrorMessage={serverErrorMessage}
        onClearServerError={() => setAddErrorReason(null)}
        onSubmitMember={handleSubmitMember}
      />

      {isLoading ? (
        <DashboardListLoading />
      ) : isError ? (
        <Paragraph color="var(--color-grey-500)">{t("dashboard.organizationProfile.logins.loadError")}</Paragraph>
      ) : members.length === 0 ? (
        <SectionEmptyState data-testid="organization-logins-empty">
          {t("dashboard.organizationProfile.logins.emptyState")}
        </SectionEmptyState>
      ) : (
        <TableScrollWrapper>
          <MemberTableContainer data-testid="organization-logins-table">
            <Table>
              <TableHeader>
                <TableHeaderCell>{t("dashboard.organizationProfile.logins.columns.name")}</TableHeaderCell>
                <TableHeaderCell>{t("dashboard.organizationProfile.logins.columns.email")}</TableHeaderCell>
                <TableHeaderCell>{t("dashboard.organizationProfile.logins.columns.role")}</TableHeaderCell>
                <TableHeaderCell $width="var(--communication-tracker-action-column-width)" />
              </TableHeader>
              <TableBody>
                {members.map((member, index) => {
                  const displayName = formatOrganizationLoginName(member.firstName, member.lastName);
                  const confirmName = formatOrganizationLoginName(member.firstName, member.lastName, member.email);
                  const roleLabel = toLabel(member.role);

                  return (
                    <TableRow
                      key={`${member.personId}-${member.role}`}
                      $isLast={index === members.length - 1}
                      data-testid="organization-login-row"
                    >
                      <TableCell>
                        <WrappedText>{displayName}</WrappedText>
                      </TableCell>
                      <TableCell>
                        <WrappedText>{member.email || EMPTY_PLACEHOLDER_VALUE}</WrappedText>
                      </TableCell>
                      <TableCell>
                        <WrappedText>{roleLabel}</WrappedText>
                      </TableCell>
                      <ActionCell>
                        <ActionButtonWithTooltip
                          tooltipText={t("dashboard.organizationProfile.logins.remove")}
                          ariaLabel={t("dashboard.organizationProfile.logins.removeAria", { name: confirmName })}
                          disabled={isRemoving}
                          onClick={() => setMemberToRemove(member)}
                        >
                          <TrashIcon size={20} />
                        </ActionButtonWithTooltip>
                      </ActionCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </MemberTableContainer>
        </TableScrollWrapper>
      )}

      {memberToRemove ? (
        <RemoveOrganizationLoginDialog
          displayName={formatOrganizationLoginName(
            memberToRemove.firstName,
            memberToRemove.lastName,
            memberToRemove.email,
          )}
          roleLabel={toLabel(memberToRemove.role)}
          isRemoving={isRemoving}
          onCancel={() => setMemberToRemove(null)}
          onConfirm={handleConfirmRemove}
        />
      ) : null}
    </SectionWrapper>
  );
};
