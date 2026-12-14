import {
  AddOrganizationMemberErrorReason,
  getAddOrganizationMemberErrorReason,
} from "@/components/Dashboard/Profile/sections/OrganizationLogins/helpers";
import { apiPathOrganizationMember, cacheTTL } from "@/config/constants";
import { useGetQuery } from "@/hooks/useGetQuery";
import { useMutationQuery } from "@/hooks/useMutationQuery";
import axios from "axios";
import {
  AgentRoleType,
  ApiOrganizationMember,
  ApiOrganizationMemberList,
  ApiOrganizationMemberPost,
} from "need4deed-sdk";

export type RemoveOrganizationMemberInput = {
  personId: number;
  role?: AgentRoleType;
};

export const organizationMembersQueryKey = (organizationId: number): string[] => [
  "organization",
  String(organizationId),
  "members",
];

export const useOrganizationMembers = (
  organizationId: number,
  onAddError?: (reason: AddOrganizationMemberErrorReason) => void,
) => {
  const apiPath = apiPathOrganizationMember(organizationId);
  const queryKey = organizationMembersQueryKey(organizationId);

  const {
    data: members = [],
    isLoading,
    isError,
  } = useGetQuery<ApiOrganizationMemberList>({
    queryKey,
    apiPath,
    staleTime: cacheTTL,
    localeIndependent: true,
  });

  const { mutate: addMember, isPending: isAdding } = useMutationQuery<
    ApiOrganizationMemberPost,
    { message: string; data: ApiOrganizationMember }
  >({
    apiPath,
    method: "post",
    successMessage: "dashboard.organizationProfile.logins.addSuccess",
    queryKeyToInvalidate: queryKey,
    onErrorCallback: (error) => {
      const reason = getAddOrganizationMemberErrorReason(error);
      if (!reason || !onAddError) return false;
      onAddError(reason);
      return true;
    },
  });

  const { mutate: removeMember, isPending: isRemoving } = useMutationQuery<RemoveOrganizationMemberInput, unknown>({
    mutationFn: ({ personId, role }) =>
      axios.delete(`${apiPath}/${personId}`, role ? { params: { role } } : undefined).then((response) => response.data),
    successMessage: "dashboard.organizationProfile.logins.removeSuccess",
    queryKeyToInvalidate: queryKey,
  });

  return {
    members,
    isLoading,
    isError,
    addMember,
    isAdding,
    removeMember,
    isRemoving,
  };
};
