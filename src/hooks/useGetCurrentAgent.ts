import { apiPathMe, apiPathOrganization, AUTH_HINT_COOKIE_NAME, cacheTTL, USER_QUERY_KEY } from "@/config/constants";
import { useGetQuery } from "@/hooks";
import { agentQueryOptions } from "@/hooks/agent-query";
import { buildReadableAgentOptions, resolveTraegerId } from "@/utils/agent-options";
import { getCookie } from "@/utils/helpers";
import { useQueries } from "@tanstack/react-query";
import axios from "axios";
import { ApiOrganizationGet, ApiUserGet, Lang } from "need4deed-sdk";
import { useParams } from "next/navigation";

const organizationQueryOptions = (id: number, lang: string) => ({
  queryKey: ["organization", String(id), lang],
  queryFn: async () => {
    const response = await axios.get<{ data: ApiOrganizationGet }>(`${apiPathOrganization}${id}`);
    return response.data;
  },
  staleTime: cacheTTL,
  enabled: !!id,
});

export const useGetCurrentAgent = () => {
  const { lang } = useParams<{ lang: Lang }>();
  const isLoggedIn = getCookie(AUTH_HINT_COOKIE_NAME) === "true";

  const { data: user, isLoading: userLoading } = useGetQuery<ApiUserGet & { agentId?: number }>({
    queryKey: USER_QUERY_KEY,
    apiPath: apiPathMe,
    staleTime: cacheTTL,
    enabled: isLoggedIn,
  });

  const agentId = user?.agentId;
  const volunteerId = user?.volunteerId;
  const userRole = user?.role;
  const agentMemberships = user?.agentMemberships ?? [];
  const agentIds = agentMemberships.map((agent) => agent.agentId);
  const organizationIds = user?.organizationMemberships?.map((org) => org.organizationId) ?? [];

  const agentQueries = useQueries({
    queries: agentIds.map((id) => agentQueryOptions(id, lang)),
  });

  const organizationQueries = useQueries({
    queries: organizationIds.map((id) => organizationQueryOptions(id, lang)),
  });

  const currentAgents = agentQueries.map((q) => q.data?.data);
  const currentOrganizations = organizationQueries.map((q) => q.data?.data);
  const readableAgentOptions = buildReadableAgentOptions({
    agentIds,
    agentMemberships,
    currentAgents,
    organizations: currentOrganizations,
  });
  const readableAgentIds = readableAgentOptions.map((option) => option.id);
  const traegerId = resolveTraegerId({
    agentIds,
    readableAgentIds,
    currentAgents,
    organizationIds,
  });

  return {
    agentId,
    agentIds,
    organizationIds,
    readableAgentIds,
    readableAgentOptions,
    isLoading: userLoading || agentQueries.some((q) => q.isLoading) || organizationQueries.some((q) => q.isLoading),
    currentAgents,
    traegerId,
    volunteerId,
    userRole,
  };
};
