"use client";
import { DashboardLayout } from "@/components/Layout";
import { ROUTES } from "@/constants/routes";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  apiPathAgent,
  apiPathOption,
  DEFAULT_MAX_COMMUTE_MINUTES,
  questionMark,
  ScreenTypes,
} from "@/config/constants";
import { PlusIcon } from "@phosphor-icons/react";
import { getReducedFilter, useGetVolunteer, useGetQuery } from "@/hooks";
import { useCsvExport } from "@/hooks/useCsvExport";
import { useGetCurrentAgent } from "@/hooks/useGetCurrentAgent";
import { exportAgentIds } from "@/utils/agent-options";
import {
  ApiAgentOpportunityExportQuery,
  ApiOpportunityListFilter,
  ApiOptionLists,
  ApiSearchSuggestion,
  Lang,
  LangProficiency,
  QueryParamsKeys,
  SearchScope,
  UserRole,
} from "need4deed-sdk";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import CardsHeader from "../common/CardsHeader/CardsHeader";
import {
  createViewFilterParams,
  EMPTY_LIST,
  getClearFilter,
  getClearSingleFilter,
} from "../common/CardsFilter/helpers";
import {
  applyMatchingPrefill,
  clearCommutePrefill,
  hasFilterParams,
  PREFILLED_PARAM,
  withPrefilledMarker,
} from "../common/CardsFilter/matchingPrefill";
import { applySearchSuggestion, withOptionFilters } from "../common/CardsFilter/selectionFilters";
import { opportunityFilterConfigs } from "./Filters/config";
import {
  DEFAULT_NGO_OPPORTUNITY_STATUSES,
  DEFAULT_OPPORTUNITY_STATUSES,
  DEFAULT_STAFF_OPPORTUNITY_STATUSES,
  defaultOpportunityCardsFilter,
  MATCHING_OPPORTUNITY_STATUSES,
  STATUS_PARAM,
} from "./Filters/constants";
import FiltersContent from "./Filters/FiltersContent";
import { OpportunityCardsFilter } from "./Filters/types";
import { createSelectedOpportunityFiltersAsFlatArray } from "./Filters/helpers";
import {
  deserializeOpportunityFilters,
  serializeOpportunityFilters,
  parseSortParam,
  SORT_PARAM,
  DEFAULT_SORT_ORDER,
} from "./helpers";
import { OpportunityListController } from "./OpportunityListController";
import { OtherOpportunities } from "./OtherOpportunities";
import { CircleIconLink } from "@/components/styled/circle-icon-button";
import { ContentRow, OpportunitiesContainer } from "./styles";
import { ExportSlot, ToolbarRow } from "../common/styles";
import { ViewMode } from "../common/types";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useScreenType } from "@/context/DeviceContext";
import { usePrefillFilters } from "../common/CardsFilter/usePrefillFilters";
import { ProjectPicker, useProjectParam } from "../common/ProjectPicker/ProjectPicker";
import { CsvExportButton } from "../common/CsvExportButton";
import { buildOpportunityListFilter, opportunityExportSort } from "./buildOpportunityListFilter";

export function Opportunities() {
  const user = useCurrentUser(true);
  const screenType = useScreenType();
  const { t, i18n } = useTranslation();
  const { mutate: exportCsv, isPending: isExporting } = useCsvExport<ApiAgentOpportunityExportQuery>();
  const { directTraegerId, agentIds: memberAgentIds } = useGetCurrentAgent();
  const [numOfOpps, setNumOfOpps] = useState(0);
  const { data: apiFilterOptions } = useGetQuery<ApiOptionLists>({ queryKey: ["options"], apiPath: apiPathOption });
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthorized: isStaff } = useAuth();
  const sortOrder = parseSortParam(searchParams.get(SORT_PARAM));
  const volunteerId = searchParams.get("volunteer") ?? undefined;
  const volunteerFilter = useGetVolunteer(volunteerId);
  const prefilledForRef = useRef<string | null>(null);

  const OTHER_OPPORTUNITIES_VIEW = "other";
  const isAgent = user?.role === UserRole.AGENT;
  const isVolunteer = user?.role === UserRole.VOLUNTEER;
  const tabs = !user
    ? []
    : [
        t("dashboard.opportunities.tabs.tab1"),
        t("dashboard.opportunities.tabs.tab2"),
        t("dashboard.opportunities.tabs.tab3"),
        ...(isAgent ? [t("dashboard.opportunities.other.title")] : []),
      ];

  const urlViewParam = searchParams.get("view");
  const VIEW_MODE_BY_TAB = [ViewMode.LIST, ViewMode.CARDS, ViewMode.MAP];
  const isOtherTab = isAgent && urlViewParam === OTHER_OPPORTUNITIES_VIEW;
  const foundIndex = VIEW_MODE_BY_TAB.findIndex((mode) => mode === urlViewParam);
  const defaultTabIndex = screenType === ScreenTypes.MOBILE ? 1 : 0;
  const selectedTabIndex = isOtherTab ? VIEW_MODE_BY_TAB.length : foundIndex === -1 ? defaultTabIndex : foundIndex;
  const viewMode = VIEW_MODE_BY_TAB[isOtherTab ? defaultTabIndex : selectedTabIndex];
  const isMapView = viewMode === ViewMode.MAP;
  const { projectId: pickedProjectId } = useProjectParam();
  const projectId = isMapView ? undefined : pickedProjectId;

  const roleDefaultStatuses = isAgent
    ? DEFAULT_NGO_OPPORTUNITY_STATUSES
    : isStaff
      ? DEFAULT_STAFF_OPPORTUNITY_STATUSES
      : EMPTY_LIST;

  const { cardsFilter, defaultStatuses, defaultAppliedRef, serializeWithDefaultMarker } = usePrefillFilters({
    searchParams,
    apiFilterOptions,
    defaultCardsFilter: defaultOpportunityCardsFilter,
    filterConfigs: opportunityFilterConfigs,
    deserializeFilters: deserializeOpportunityFilters,
    serializeFilters: serializeOpportunityFilters,
    defaultStatuses: DEFAULT_OPPORTUNITY_STATUSES,
    roleDefaultStatuses,
    skipDefaults: Boolean(volunteerId || isOtherTab),
    isReady: Boolean(user),
  });

  const exportAgents = exportAgentIds(projectId, memberAgentIds, directTraegerId);
  const handleExport = () => {
    const listFilter = buildOpportunityListFilter({
      filter: cardsFilter,
      apiFilterOptions,
      volunteerId,
      agentId: projectId,
      isVolunteer,
      defaultStatuses,
    });
    exportAgents.forEach((agentId) =>
      exportCsv({
        apiPath: `${apiPathAgent}/${agentId}/opportunity/export`,
        filename: `opportunities-agent-${agentId}.csv`,
        params: {
          ...opportunityExportSort(sortOrder),
          language: i18n.language as Lang,
          filter: getReducedFilter(listFilter) as ApiOpportunityListFilter,
        },
      }),
    );
  };

  useEffect(() => {
    if (!volunteerId || !volunteerFilter || !apiFilterOptions) return;
    if (prefilledForRef.current === volunteerId) return;
    prefilledForRef.current = volunteerId;
    if (hasFilterParams(searchParams, Object.keys(opportunityFilterConfigs))) return;

    const prefilled = applyMatchingPrefill(
      withOptionFilters(opportunityFilterConfigs, defaultOpportunityCardsFilter, apiFilterOptions),
      {
        districtIds: volunteerFilter.districtIds,
        languages: volunteerFilter.languages.filter(({ proficiency }) => proficiency !== LangProficiency.BEGINNER),
        availability: volunteerFilter.availability,
        hasCommuteSource: true,
        maxCommuteMinutes: DEFAULT_MAX_COMMUTE_MINUTES,
      },
      { district: apiFilterOptions.district, language: apiFilterOptions.language },
    );
    MATCHING_OPPORTUNITY_STATUSES.forEach((status) => {
      prefilled.status[status] = true;
    });
    router.replace(pathname + questionMark + withPrefilledMarker(serializeOpportunityFilters(prefilled, searchParams)));
  }, [apiFilterOptions, volunteerFilter, volunteerId, pathname, router, searchParams]);

  const pushFilterUrl = (params: URLSearchParams | string) => {
    const query = params.toString();
    router.push(query ? pathname + questionMark + query : pathname, { scroll: false });
  };

  const handleSearchInputChange = (searchInput: string) => {
    handleFilterUpdate((prev) => ({ ...prev, search: searchInput }));
  };

  const handleSuggestionPick = (suggestion: ApiSearchSuggestion) => {
    if (!suggestion.filterKey && suggestion.id) {
      router.push(ROUTES.opportunityDetail(i18n.language, suggestion.id));
      return;
    }
    handleFilterUpdate((prev) => applySearchSuggestion(opportunityFilterConfigs, prev, suggestion, apiFilterOptions));
  };

  const handleSortChange = (order: string) => {
    const sort = parseSortParam(order);
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    if (sort === DEFAULT_SORT_ORDER) params.delete(SORT_PARAM);
    else params.set(SORT_PARAM, sort);
    router.push(pathname + questionMark + params.toString());
  };

  const handleTabChange = (index: number, searchInput?: string) => {
    const targetViewMode =
      index === VIEW_MODE_BY_TAB.length ? OTHER_OPPORTUNITIES_VIEW : (VIEW_MODE_BY_TAB[index] ?? ViewMode.LIST);

    const params = createViewFilterParams(searchParams, targetViewMode, searchInput);

    router.push(pathname + questionMark + params.toString());
  };

  const extraSortOptions = [
    { value: "appointment-proximal", label: t("dashboard.sortBy.appointmentProximal") },
    { value: "appointment-distant", label: t("dashboard.sortBy.appointmentDistant") },
  ];

  const handleFilterUpdate = (
    newFilter: OpportunityCardsFilter | ((prev: OpportunityCardsFilter) => OpportunityCardsFilter),
  ) => {
    defaultAppliedRef.current = true;
    const updatedFilter = typeof newFilter === "function" ? newFilter(cardsFilter) : newFilter;
    pushFilterUrl(serializeWithDefaultMarker(updatedFilter));
  };

  const handleRemoveVolunteerFilter = () => {
    const wasPrefilled = searchParams.has(PREFILLED_PARAM);
    const cleared = wasPrefilled ? getClearFilter(cardsFilter) : clearCommutePrefill(cardsFilter);
    if (wasPrefilled) {
      roleDefaultStatuses.forEach((status) => {
        cleared.status[status] = true;
      });
    }
    const params = new URLSearchParams(serializeOpportunityFilters(cleared, searchParams));
    params.delete("volunteer");
    params.delete(PREFILLED_PARAM);
    pushFilterUrl(params);
  };

  const handleClearFilter = (filterKey: string, parentKey?: string) => {
    defaultAppliedRef.current = true;
    const cleared =
      filterKey === QueryParamsKeys.COMMUTE_VOLUNTEER_ID
        ? clearCommutePrefill(cardsFilter)
        : getClearSingleFilter(cardsFilter, filterKey, parentKey);
    pushFilterUrl(serializeWithDefaultMarker(cleared));
  };

  const handleClearAllFilters = () => {
    defaultAppliedRef.current = true;
    const cleared = {
      ...getClearFilter(cardsFilter),
      search: cardsFilter.search,
      hasCommuteSource: cardsFilter.hasCommuteSource,
    };
    pushFilterUrl(serializeWithDefaultMarker(cleared));
  };

  const activeFilters = createSelectedOpportunityFiltersAsFlatArray(cardsFilter, handleFilterUpdate, t).filter(
    ({ parentKey }) => !isVolunteer || parentKey !== STATUS_PARAM,
  );

  return (
    <DashboardLayout>
      <OpportunitiesContainer data-testid="opportunities-container">
        <CardsHeader
          header={t("dashboard.opportunities.opportunities")}
          resultCounter={numOfOpps}
          resultText={t("dashboard.home.sidebar.opportunities")}
          tabs={tabs}
          selectedTabIndex={selectedTabIndex}
          setSelectedTabIndex={handleTabChange}
          showSort={viewMode !== ViewMode.MAP}
          filtersContent={
            <FiltersContent
              setFilter={handleFilterUpdate}
              filter={cardsFilter}
              viewMode={viewMode}
              isMatchMode={!!volunteerId}
            />
          }
          onSearchInputChange={handleSearchInputChange}
          searchScope={isOtherTab ? undefined : SearchScope.OPPORTUNITY}
          onSuggestionPick={handleSuggestionPick}
          searchValue={cardsFilter.search}
          searchPlaceholder={t("dashboard.opportunities.card.search")}
          sortOrder={sortOrder}
          onSortOrderChange={handleSortChange}
          extraSortOptions={extraSortOptions}
          activeFilters={isOtherTab ? [] : activeFilters}
          onClearAllFilters={handleClearAllFilters}
          onClearFilter={handleClearFilter}
          entityFilter={
            volunteerFilter && !isOtherTab ? { ...volunteerFilter, onRemove: handleRemoveVolunteerFilter } : undefined
          }
          showListControls={!isOtherTab}
          headerAction={
            isStaff && (
              <CircleIconLink
                href={ROUTES.newOpportunity(i18n.language)}
                aria-label={t("dashboard.home.createOpportunity")}
              >
                <PlusIcon size={16} weight="bold" />
              </CircleIconLink>
            )
          }
        />
        {!isOtherTab && isAgent && (
          <ToolbarRow>
            {!isMapView && <ProjectPicker />}
            <ExportSlot>
              <CsvExportButton onClick={handleExport} disabled={isExporting || exportAgents.length === 0} />
            </ExportSlot>
          </ToolbarRow>
        )}
        {isOtherTab ? (
          <OtherOpportunities search={cardsFilter.search} setCount={setNumOfOpps} />
        ) : (
          <ContentRow>
            <OpportunityListController
              setNumOfOpps={setNumOfOpps}
              sortOrder={sortOrder}
              filter={cardsFilter}
              setFilter={handleFilterUpdate}
              apiFilterOptions={apiFilterOptions}
              volunteerId={volunteerId}
              viewMode={viewMode}
              volunteerFilter={volunteerFilter}
              defaultStatuses={defaultStatuses}
              agentId={projectId}
            />
          </ContentRow>
        )}
      </OpportunitiesContainer>
    </DashboardLayout>
  );
}
