import { useGetQuery } from "@/hooks";
import { ApiOpportunityAuditLogGet, ApiVolunteerAuditLogGet } from "need4deed-sdk";
import { apiPathOpportunity, apiPathVolunteer } from "@/config/constants";

export const useGetVolunteerActivityLog = (volunteerId: number) => {
  const queryKey = ["volunteer", String(volunteerId), "activity-log"];

  const { data: activities = [], isLoading } = useGetQuery<ApiVolunteerAuditLogGet[]>({
    queryKey,
    apiPath: `${apiPathVolunteer}/${volunteerId}/activity-log`,
  });

  return {
    activities,
    isLoading,
  };
};

export const useGetOpportunityActivityLog = (opportunityId: number, enabled: boolean) => {
  const { data: activities = [] } = useGetQuery<ApiOpportunityAuditLogGet[]>({
    queryKey: ["opportunity", String(opportunityId), "audit-log"],
    apiPath: `${apiPathOpportunity}/${opportunityId}/audit-log`,
    enabled,
  });

  return activities;
};
