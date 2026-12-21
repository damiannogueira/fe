"use client";
import { DashboardLayout } from "@/components/Layout";
import { ROUTES } from "@/constants/routes";
import { PlusIcon } from "@phosphor-icons/react";
import { AgentListController } from "./AgentListController";
import { CreateAgentDialog } from "./CreateAgentDialog/CreateAgentDialog";
import { PendingMemberships } from "./PendingMemberships";
import { CircleIconButton } from "@/components/styled/circle-icon-button";
import { AgentsContainer, ContentRow } from "./styles";
import CardsHeader from "../common/CardsHeader/CardsHeader";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ApiAgentGetList, ApiOptionLists, ApiSearchSuggestion, SearchScope, SortOrder, UserRole } from "need4deed-sdk";
import { useGetQuery } from "@/hooks";
import { apiPathOption, questionMark, ScreenTypes } from "@/config/constants";
import { AgentCardsFilter } from "./Filters/types";
import { createSelectedAgentFiltersAsFlatArray } from "./Filters/helpers";
import { defaultAgentCardsFilter } from "./Filters/constants";
import { createViewFilterParams, getClearFilter, getClearSingleFilter } from "../common/CardsFilter/helpers";
import { applySearchSuggestion, withOptionFilters } from "../common/CardsFilter/selectionFilters";
import { agentFilterConfigs } from "./Filters/config";
import { deserializeAgentFilters, serializeAgentFilters } from "./helpers";
import FiltersContent from "./Filters/FiltersContent";
import { ViewMode } from "../common/types";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGetOpportunity } from "@/hooks/useGetOpportunity";
import { useTransferOpportunityToAgent } from "@/hooks/useTransferOpportunityToAgent";
import { ConfirmationDialog } from "@/components/core/common/ConfirmationDialog";
import { useScreenType } from "@/context/DeviceContext";

export const Agents = () => {
  const user = useCurrentUser(true);
  const isAgent = user?.role === UserRole.AGENT;
  const screenType = useScreenType();
  const canCreateAgent = user?.role === UserRole.COORDINATOR || user?.role === UserRole.ADMIN;
  const { t, i18n } = useTranslation();
  const [isCreateAgentOpen, setIsCreateAgentOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState(SortOrder.NewToOld);
  const [numOfAgents, setNumOfAgents] = useState(0);
  const [cardsFilter, setCardsFilter] = useState(defaultAgentCardsFilter);
  const { data: apiFilterOptions } = useGetQuery<ApiOptionLists>({ queryKey: ["options"], apiPath: apiPathOption });
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const transferOpportunityId = searchParams.get("transferOpportunity") ?? undefined;
  const transferOpportunity = useGetOpportunity(transferOpportunityId);
  const [agentToTransferTo, setAgentToTransferTo] = useState<ApiAgentGetList | undefined>(undefined);

  const { mutate: transferMutate } = useTransferOpportunityToAgent(Number(transferOpportunityId), () => {
    setAgentToTransferTo(undefined);
    if (transferOpportunityId) router.push(ROUTES.opportunityDetail(i18n.language, Number(transferOpportunityId)));
  });

  const handleTransferConfirm = () => {
    if (!agentToTransferTo) return;
    transferMutate({ agent: { id: agentToTransferTo.id } });
  };

  const tabs = !user
    ? []
    : isAgent
      ? [t("dashboard.agents.tabs.tab2"), t("dashboard.agents.tabs.tab3")]
      : [t("dashboard.agents.tabs.tab1"), t("dashboard.agents.tabs.tab2"), t("dashboard.agents.tabs.tab3")];

  const urlViewParam = searchParams.get("view");
  const VIEW_MODE_BY_TAB = isAgent ? [ViewMode.CARDS, ViewMode.MAP] : [ViewMode.LIST, ViewMode.CARDS, ViewMode.MAP];
  const defaultTabIndex = screenType === ScreenTypes.MOBILE && user && !isAgent ? 1 : 0;
  const foundIndex = VIEW_MODE_BY_TAB.findIndex((mode) => mode === urlViewParam);
  const selectedTabIndex = foundIndex === -1 ? defaultTabIndex : foundIndex;
  const viewMode = VIEW_MODE_BY_TAB[selectedTabIndex] ?? ViewMode.CARDS;

  const handleTabChange = (index: number, searchInput?: string) => {
    const targetViewMode = VIEW_MODE_BY_TAB[index] ?? ViewMode.CARDS;

    const params = createViewFilterParams(searchParams, targetViewMode, searchInput);

    router.push(pathname + questionMark + params.toString());
  };

  const handleSearchInputChange = (searchInput: string) => {
    handleFilterUpdate((prev) => ({ ...prev, search: searchInput }));
  };

  const handleSuggestionPick = (suggestion: ApiSearchSuggestion) => {
    if (!suggestion.filterKey && suggestion.id && !transferOpportunityId) {
      router.push(ROUTES.organizationDetail(i18n.language, suggestion.id));
      return;
    }
    handleFilterUpdate((prev) => applySearchSuggestion(agentFilterConfigs, prev, suggestion, apiFilterOptions));
  };

  const handleSortChange = (order: string) => {
    setSortOrder(order as SortOrder);
  };

  const handleFilterUpdate = (newFilter: AgentCardsFilter | ((prev: AgentCardsFilter) => AgentCardsFilter)) => {
    const updatedFilter = typeof newFilter === "function" ? newFilter(cardsFilter) : newFilter;
    setCardsFilter(updatedFilter);
    router.push(pathname + questionMark + serializeAgentFilters(updatedFilter, searchParams), {
      scroll: false,
    });
  };

  const handleClearFilter = (filterKey: string, parentKey?: string) => {
    const cleared = getClearSingleFilter(cardsFilter, filterKey, parentKey);
    setCardsFilter(cleared);
    router.push(pathname + questionMark + serializeAgentFilters(cleared, searchParams));
  };

  const handleClearAllFilters = () => {
    const cleared = { ...getClearFilter(cardsFilter), search: cardsFilter.search };
    setCardsFilter(cleared);
    router.push(pathname + questionMark + serializeAgentFilters(cleared, searchParams));
  };

  const handleCancelTransfer = () => {
    setAgentToTransferTo(undefined);
    if (transferOpportunityId) router.push(ROUTES.opportunityDetail(i18n.language, Number(transferOpportunityId)));
  };

  useEffect(() => {
    if (!apiFilterOptions) return;

    setCardsFilter((prev) => {
      const baseFilters = withOptionFilters(agentFilterConfigs, prev, apiFilterOptions);

      return deserializeAgentFilters(baseFilters, searchParams);
    });
  }, [apiFilterOptions, searchParams]);

  const activeFilters = createSelectedAgentFiltersAsFlatArray(cardsFilter, setCardsFilter, t);

  return (
    <DashboardLayout>
      <AgentsContainer data-testid="agents-container">
        <CardsHeader
          header={
            transferOpportunityId
              ? t("dashboard.agents.transferMode.header", { name: transferOpportunity?.name })
              : t("dashboard.agents.agents")
          }
          resultCounter={numOfAgents}
          resultText={t("dashboard.home.sidebar.agents")}
          tabs={tabs}
          selectedTabIndex={selectedTabIndex}
          setSelectedTabIndex={handleTabChange}
          showSort={viewMode !== ViewMode.MAP}
          filtersContent={<FiltersContent setFilter={handleFilterUpdate} filter={cardsFilter} viewMode={viewMode} />}
          onSearchInputChange={handleSearchInputChange}
          searchScope={SearchScope.AGENT}
          onSuggestionPick={handleSuggestionPick}
          searchValue={cardsFilter.search}
          searchPlaceholder={t("dashboard.agents.card.search")}
          sortOrder={sortOrder}
          onSortOrderChange={handleSortChange}
          activeFilters={activeFilters}
          onClearAllFilters={handleClearAllFilters}
          onClearFilter={handleClearFilter}
          headerAction={
            canCreateAgent && (
              <CircleIconButton
                type="button"
                onClick={() => setIsCreateAgentOpen(true)}
                aria-label={t("dashboard.agents.createAgent.button")}
              >
                <PlusIcon size={16} weight="bold" />
              </CircleIconButton>
            )
          }
        />
        <PendingMemberships />
        <ContentRow>
          <AgentListController
            setNumOfAgents={setNumOfAgents}
            sortOrder={sortOrder}
            filter={cardsFilter}
            setFilter={handleFilterUpdate}
            apiFilterOptions={apiFilterOptions}
            viewMode={viewMode}
            onSelect={transferOpportunityId ? setAgentToTransferTo : undefined}
          />
        </ContentRow>
      </AgentsContainer>
      {agentToTransferTo && (
        <ConfirmationDialog
          title={t("dashboard.agents.transferMode.confirmTitle")}
          message={t("dashboard.agents.transferMode.confirmMessage", {
            opportunityName: transferOpportunity?.name,
            agentName: agentToTransferTo.title,
          })}
          confirmText={t("dashboard.agents.transferMode.confirmButton")}
          onCancel={handleCancelTransfer}
          onConfirm={handleTransferConfirm}
        />
      )}
      {canCreateAgent && <CreateAgentDialog isOpen={isCreateAgentOpen} onClose={() => setIsCreateAgentOpen(false)} />}
    </DashboardLayout>
  );
};
