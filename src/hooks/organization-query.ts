import { apiPathOrganization, cacheTTL } from "@/config/constants";
import { fetchData } from "@/hooks/useGetQuery";
import { ApiOrganizationGet } from "need4deed-sdk";

export const organizationQueryOptions = (id: number, lang: string) => ({
  queryKey: ["organization", String(id), lang],
  queryFn: () => fetchData<ApiOrganizationGet>(`${apiPathOrganization}${id}`, {}),
  staleTime: cacheTTL,
  enabled: !!id,
});
