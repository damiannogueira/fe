import { apiPathOpportunity } from "@/config/constants";
import { useMutationQuery } from "@/hooks";
import { ApiOpportunityDeleteOutcome, ApiOpportunityDeleteResult, Id } from "need4deed-sdk";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const SUCCESS_MESSAGE: Record<ApiOpportunityDeleteOutcome, string> = {
  deleted: "dashboard.opportunityProfile.dangerZone.deleteSuccess",
  closed: "dashboard.opportunityProfile.dangerZone.closeSuccess",
};

export const useDeleteOpportunity = (opportunityId: Id, onSuccess?: () => void) => {
  const { t } = useTranslation();
  return useMutationQuery<unknown, { data: ApiOpportunityDeleteResult }>({
    apiPath: `${apiPathOpportunity}/${opportunityId}`,
    method: "delete",
    queryKeyToInvalidate: [["opportunities"], ["agent-opportunities"]],
    noToast: true,
    onSuccessCallback: ({ data }) => {
      toast.success(`${t(SUCCESS_MESSAGE[data.outcome])} 🎉`);
      onSuccess?.();
    },
  });
};
