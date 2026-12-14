import {
  AddOrganizationMemberErrorReason,
  getAddOrganizationMemberErrorReason,
  isNotFoundError,
} from "@/components/Dashboard/Profile/sections/OrganizationLogins/helpers";
import { apiPathOrganizationMember, cacheTTL } from "@/config/constants";
import { useGetQuery } from "@/hooks/useGetQuery";
import { mutateData, useMutationQuery } from "@/hooks/useMutationQuery";
import { useQueryClient } from "@tanstack/react-query";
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
  const queryClient = useQueryClient();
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
    toastOnError: false,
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
      if (reason === "alreadyMember") {
        queryClient.invalidateQueries({ queryKey });
      }
      if (!reason || !onAddError) return false;
      onAddError(reason);
      return true;
    },
  });

  const { mutate: removeMember, isPending: isRemoving } = useMutationQuery<RemoveOrganizationMemberInput, unknown>({
    mutationFn: ({ personId, role }) =>
      mutateData(`${apiPath}/${personId}`, "delete", undefined, role ? { role } : undefined),
    successMessage: "dashboard.organizationProfile.logins.removeSuccess",
    queryKeyToInvalidate: queryKey,
    onErrorCallback: (error) => {
      if (isNotFoundError(error)) {
        queryClient.invalidateQueries({ queryKey });
      }
      return false;
    },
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
