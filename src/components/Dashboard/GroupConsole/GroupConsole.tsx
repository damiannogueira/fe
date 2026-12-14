"use client";

import { Button } from "@/components/core/button";
import { ConfirmationDialog } from "@/components/core/common/ConfirmationDialog";
import { DashboardListLoading } from "@/components/Dashboard/common/DashboardListLoading";
import { PendingMemberships } from "@/components/Dashboard/Agents/PendingMemberships";
import { useEnumTranslation } from "@/components/Dashboard/Profile/sections/ContactDetails/shared";
import { PageContainer } from "@/components/Dashboard/Profile/styles";
import { DashboardLayout } from "@/components/Layout";
import { Heading2, Heading4, Paragraph } from "@/components/styled/text";
import { AGENT_ROLE_KEYS, apiPathAgent, apiPathAgentMembership } from "@/config/constants";
import { ROUTES } from "@/constants/routes";
import { useMutationQuery } from "@/hooks";
import { MEMBERSHIPS_ACTIVE_KEY, useActiveMemberships, useAgentTitles } from "@/hooks/use-group-members";
import { useCurrentUserQuery } from "@/hooks/useCurrentUser";
import {
  canManageMember,
  groupMembersByAgent,
  MANAGEABLE_ROLES,
  managedGroups,
  memberName,
} from "@/utils/group-membership";
import axios from "axios";
import { AgentRoleType, ApiAgentMembership } from "need4deed-sdk";
import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Field, FieldLabel, Select } from "../Home/Statistics/styles";
import { AgentCard, AgentHeader, Links, MemberList, MemberRow, MemberMeta, Section } from "./styles";

const KEY = "dashboard.groupConsole";

type RoleChange = { membership: ApiAgentMembership; role: AgentRoleType };

export function GroupConsole() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { data: user, isLoading: isUserLoading } = useCurrentUserQuery(true);
  const groups = managedGroups(user);
  const [pickedGroupId, setPickedGroupId] = useState<number>();
  const group = groups.find(({ groupId }) => groupId === pickedGroupId) ?? groups[0];
  const { toLabel } = useEnumTranslation(AGENT_ROLE_KEYS, "dashboard.agentProfile.contactDetails.roles");
  const [removing, setRemoving] = useState<ApiAgentMembership>();
  const [pendingRoles, setPendingRoles] = useState<Record<number, AgentRoleType>>({});

  const { data: memberships, isLoading, isError } = useActiveMemberships(groups.length > 0);
  const titleOf = useAgentTitles(group?.agentIds ?? []);
  const agents = group ? groupMembersByAgent(group.agentIds, memberships ?? [], titleOf) : [];

  const changeRole = useMutationQuery<RoleChange, unknown>({
    mutationFn: ({ membership, role }) =>
      axios.patch(`${apiPathAgent}/${membership.agentId}/contact/${membership.id}`, { role }).then((r) => r.data),
    successMessage: `${KEY}.roleChanged`,
    queryKeyToInvalidate: [MEMBERSHIPS_ACTIVE_KEY, ["agent"]],
  });
  const remove = useMutationQuery<number, unknown>({
    mutationFn: (id) => axios.delete(`${apiPathAgentMembership}/${id}`).then((r) => r.data),
    successMessage: `${KEY}.removed`,
    queryKeyToInvalidate: [MEMBERSHIPS_ACTIVE_KEY, ["agent"]],
  });
  const isBusy = changeRole.isPending || remove.isPending;

  return (
    <DashboardLayout>
      <PageContainer>
        <Heading2>{group ? t(`${KEY}.titleOf`, { group: group.groupTitle }) : t(`${KEY}.title`)}</Heading2>
        {isUserLoading ? (
          <DashboardListLoading />
        ) : !group ? (
          <Paragraph color="var(--color-grey-500)">{t(`${KEY}.noGroup`)}</Paragraph>
        ) : (
          <Section>
            {groups.length > 1 && (
              <Field>
                <FieldLabel htmlFor="group-console-group">{t(`${KEY}.group`)}</FieldLabel>
                <Select
                  id="group-console-group"
                  value={group.groupId}
                  onChange={(event) => setPickedGroupId(Number(event.target.value))}
                >
                  {groups.map(({ groupId, groupTitle }) => (
                    <option key={groupId} value={groupId}>
                      {groupTitle}
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            <Links>
              <Link href={ROUTES.volunteers(lang)}>{t(`${KEY}.volunteers`)}</Link>
              <Link href={ROUTES.statistics(lang)}>{t(`${KEY}.statistics`)}</Link>
            </Links>

            <PendingMemberships agentIds={group.agentIds} />

            {isLoading ? (
              <DashboardListLoading />
            ) : isError ? (
              <Paragraph color="var(--color-grey-500)">{t(`${KEY}.loadError`)}</Paragraph>
            ) : (
              agents.map(({ agentId, agentTitle, members }) => (
                <AgentCard key={agentId} aria-labelledby={`group-console-agent-${agentId}`}>
                  <AgentHeader>
                    <Heading4 id={`group-console-agent-${agentId}`} margin={0}>
                      {agentTitle}
                    </Heading4>
                    <Link href={ROUTES.organizationDetail(lang, agentId)}>{t(`${KEY}.addMember`)}</Link>
                  </AgentHeader>
                  {members.length === 0 ? (
                    <Paragraph color="var(--color-grey-500)">{t(`${KEY}.noMembers`)}</Paragraph>
                  ) : (
                    <MemberList>
                      {members.map((membership) => {
                        const canManage = canManageMember(membership, user?.personId);
                        return (
                          <MemberRow key={membership.id}>
                            <MemberMeta>
                              <strong>{memberName(membership)}</strong>
                              <span>{membership.person?.email}</span>
                            </MemberMeta>
                            {canManage ? (
                              <>
                                <Select
                                  aria-label={t(`${KEY}.roleOf`, { name: memberName(membership) })}
                                  value={pendingRoles[membership.id] ?? membership.role}
                                  disabled={isBusy}
                                  onChange={(event) => {
                                    const role = event.target.value as AgentRoleType;
                                    setPendingRoles((roles) => ({ ...roles, [membership.id]: role }));
                                    changeRole.mutate(
                                      { membership, role },
                                      {
                                        onError: () =>
                                          setPendingRoles((roles) => {
                                            const next = { ...roles };
                                            delete next[membership.id];
                                            return next;
                                          }),
                                      },
                                    );
                                  }}
                                >
                                  {MANAGEABLE_ROLES.map((role) => (
                                    <option key={role} value={role}>
                                      {toLabel(role)}
                                    </option>
                                  ))}
                                </Select>
                                <Button
                                  text={t(`${KEY}.remove`)}
                                  onClick={() => setRemoving(membership)}
                                  backgroundcolor="var(--color-white)"
                                  textColor="var(--color-red-600)"
                                  border="1px solid var(--color-red-600)"
                                  disabled={isBusy}
                                />
                              </>
                            ) : (
                              <span>
                                {toLabel(membership.role)}
                                {membership.person?.id === user?.personId && ` · ${t(`${KEY}.you`)}`}
                              </span>
                            )}
                          </MemberRow>
                        );
                      })}
                    </MemberList>
                  )}
                </AgentCard>
              ))
            )}
          </Section>
        )}

        {removing && (
          <ConfirmationDialog
            title={t(`${KEY}.removeTitle`)}
            message={t(`${KEY}.removeMessage`, { name: memberName(removing), org: removing.agentTitle })}
            confirmText={t(`${KEY}.remove`)}
            cancelText={t(`${KEY}.cancel`)}
            onCancel={() => setRemoving(undefined)}
            confirmDisabled={remove.isPending}
            cancelDisabled={remove.isPending}
            onConfirm={() => remove.mutate(removing.id, { onSuccess: () => setRemoving(undefined) })}
          />
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
