import type { ApiAgentGet, ApiAgentMembershipSummary, ApiOrganizationGet, OptionItem } from "need4deed-sdk";

export function sortAgentOptions(
  agentIds: number[],
  agents: Array<Pick<ApiAgentGet, "id" | "title"> | undefined>,
): OptionItem[] {
  return agentIds
    .map((id) => ({ id, title: agents.find((agent) => agent?.id === id)?.title ?? String(id) }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

type ReadableAgentOptionsInput = {
  agentIds: number[];
  agentMemberships?: ApiAgentMembershipSummary[];
  currentAgents?: Array<Pick<ApiAgentGet, "id" | "title"> | undefined>;
  organizations?: Array<Pick<ApiOrganizationGet, "agents"> | undefined>;
};

export function buildReadableAgentOptions({
  agentIds,
  agentMemberships = [],
  currentAgents = [],
  organizations = [],
}: ReadableAgentOptionsInput): OptionItem[] {
  const byId = new Map<number, string>();

  for (const id of agentIds) {
    const title =
      currentAgents.find((agent) => agent?.id === id)?.title ||
      agentMemberships.find((membership) => membership.agentId === id)?.agentTitle ||
      String(id);
    byId.set(id, title);
  }

  for (const organization of organizations) {
    for (const agent of organization?.agents ?? []) {
      const existing = byId.get(agent.id);
      if (!existing || existing === String(agent.id)) {
        byId.set(agent.id, agent.title || String(agent.id));
      }
    }
  }

  return Array.from(byId, ([id, title]) => ({ id, title })).sort((a, b) => a.title.localeCompare(b.title));
}

type TraegerIdInput = {
  agentIds: number[];
  readableAgentIds: number[];
  currentAgents: Array<Pick<ApiAgentGet, "organization"> | undefined>;
  organizationIds: number[];
};

export function resolveDirectTraegerId(
  agentIds: number[],
  currentAgents: Array<Pick<ApiAgentGet, "organization"> | undefined>,
): number | undefined {
  const traegerIds = new Set(currentAgents.map((agent) => agent?.organization?.id ?? null));
  const [sharedTraegerId] = traegerIds;
  return agentIds.length > 1 && traegerIds.size === 1 && sharedTraegerId ? sharedTraegerId : undefined;
}

export function resolveTraegerId({
  agentIds,
  readableAgentIds,
  currentAgents,
  organizationIds,
}: TraegerIdInput): number | undefined {
  if (organizationIds.length === 1) {
    if (readableAgentIds.length < 2) return undefined;
    const [orgId] = organizationIds;
    const hasOtherDirectOrg = currentAgents.some((agent) => agent !== undefined && agent.organization?.id !== orgId);
    return hasOtherDirectOrg ? undefined : orgId;
  }

  if (organizationIds.length > 1) return undefined;

  return resolveDirectTraegerId(agentIds, currentAgents);
}

type ProjectIdInput = {
  requested: string | null;
  agentIds: number[];
  isAgent: boolean;
  isLoading: boolean;
  traegerId: number | undefined;
  hasOrganizationMembership?: boolean;
};

export function resolveProjectId({
  requested,
  agentIds,
  isAgent,
  isLoading,
  traegerId,
  hasOrganizationMembership = false,
}: ProjectIdInput) {
  const id = Number(requested);
  if (!isAgent || !Number.isInteger(id) || id <= 0) return undefined;
  if (agentIds.length < 2 || !agentIds.includes(id)) return undefined;
  return isLoading || traegerId || hasOrganizationMembership ? id : undefined;
}

export function exportAgentIds(
  projectId: number | undefined,
  agentIds: number[],
  traegerId: number | undefined,
): number[] {
  if (projectId) return agentIds.includes(projectId) ? [projectId] : [];
  return traegerId ? agentIds.slice(0, 1) : agentIds;
}
