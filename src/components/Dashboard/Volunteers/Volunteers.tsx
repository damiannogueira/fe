"use client";

import { DashboardLayout } from "@/components/Layout";
import { useCallback, useEffect, useRef, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import {
  apiPathAgent,
  apiPathOption,
  DEFAULT_MAX_COMMUTE_MINUTES,
  questionMark,
  ScreenTypes,
  USER_QUERY_KEY,
} from "@/config/constants";
import { getReducedFilter, useGetOpportunity, useGetQuery } from "@/hooks";
import { useCsvExport } from "@/hooks/useCsvExport";
import { useGetCurrentAgent } from "@/hooks/useGetCurrentAgent";
import { exportAgentIds, sortAgentOptions } from "@/utils/agent-options";
import {
  ApiAgentVolunteerExportQuery,
  ApiOptionLists,
  ApiSearchSuggestion,
  ApiVolunteerListFilter,
  Lang,
  LangPurpose,
  ProfileVolunteeringType,
  QueryParamsKeys,
  SearchScope,
  SortOrder,
  UserRole,
  VolunteerStateEngagementType,
} from "need4deed-sdk";
import { ROUTES } from "@/constants/routes";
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
import { volunteerFilterConfigs } from "./Filters/config";
import {
  DEFAULT_NGO_VOLUNTEER_ENGAGEMENTS,
  DEFAULT_STAFF_VOLUNTEER_ENGAGEMENTS,
  DEFAULT_VOLUNTEER_ENGAGEMENTS,
  defaultVolunteerCardsFilter,
} from "./Filters/constants";
import FiltersContent from "./Filters/FiltersContent";
import { VolunteerCardsFilter } from "./Filters/types";
import { createSelectedFilterItemsAsFlatArray, deserializeVolunteerFilters, serializeFilters } from "./helpers";
import { VolunteerListController } from "./VolunteerListController";
import { ViewMode } from "../common/types";
import { useCurrentUserQuery } from "@/hooks/useCurrentUser";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardListLoading } from "../common/DashboardListLoading";
import { ErrorMessage } from "@/components/core/common";
import { Button } from "@/components/core/button";
import { useScreenType } from "@/context/DeviceContext";
import { usePrefillFilters } from "../common/CardsFilter/usePrefillFilters";
import { ProjectPicker, useProjectParam } from "../common/ProjectPicker/ProjectPicker";
import { CsvExportButton } from "../common/CsvExportButton";
import { Modal } from "@/components/core/modal";
import { VolunteerImport } from "../Home/NgoVolunteers/VolunteerImport";
import { Select } from "@/components/core/common/select";
import { ExportSlot, ToolbarRow } from "../common/styles";
import { buildVolunteerListFilter } from "./buildVolunteerListFilter";
import { ConfirmationDialog } from "@/components/core/common/ConfirmationDialog/ConfirmationDialog";
import { volunteerExportCriteria, volunteerExportScope } from "@/utils/volunteer-export-scope";

const SCOPE_PARAM = "scope";
const NO_OWNER_AGENT = "none";

enum VolunteerScope {
  MINE = "mine",
  NEED4DEED = "need4deed",
}

export function Volunteers() {
  const { data: user, isLoading: isUserLoading, isError: isUserError } = useCurrentUserQuery(true, false);
  const queryClient = useQueryClient();
  const isAgent = user?.role === UserRole.AGENT;
  const screenType = useScreenType();
  const { t, i18n } = useTranslation();
  const { mutate: exportCsv, isPending: isExporting } = useCsvExport<ApiAgentVolunteerExportQuery>();
  const {
    directTraegerId,
    agentIds: memberAgentIds,
    readableAgentIds,
    readableAgentOptions,
    currentAgents,
  } = useGetCurrentAgent();
  const [numOfVols, setNumOfVols] = useState(0);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importTarget, setImportTarget] = useState<number>();
  const [isImporting, setIsImporting] = useState(false);
  const isImportingRef = useRef(false);
  const handleImportPending = useCallback((pending: boolean) => {
    isImportingRef.current = pending;
    setIsImporting(pending);
  }, []);
  const closeImport = useCallback(() => {
    if (!isImportingRef.current) setIsImportOpen(false);
  }, []);
  const [isExportConfirmOpen, setIsExportConfirmOpen] = useState(false);
  const cancelExport = useCallback(() => setIsExportConfirmOpen(false), []);
  const [sortOrder, setSortOrder] = useState(SortOrder.NewToOld);
  const { data: apiFilterOptions } = useGetQuery<ApiOptionLists>({ queryKey: ["options"], apiPath: apiPathOption });
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { projectId: pickedProjectId } = useProjectParam();
  const isMapView = searchParams.get("view") === ViewMode.MAP;
  const projectId = isMapView ? undefined : pickedProjectId;
  const opportunityId = searchParams.get("opportunity") ?? undefined;
  const opportunityFilter = useGetOpportunity(opportunityId);
  const prefilledForRef = useRef<string | null>(null);

  const isExplicitEngagementClear = searchParams.getAll(QueryParamsKeys.ENGAGEMENT).includes("");

  const scope =
    searchParams.get(SCOPE_PARAM) === VolunteerScope.NEED4DEED ? VolunteerScope.NEED4DEED : VolunteerScope.MINE;
  const isMyVolunteers = isAgent && scope === VolunteerScope.MINE;
  const ownerAgents = !isAgent
    ? undefined
    : isMyVolunteers
      ? projectId
        ? [String(projectId)]
        : readableAgentIds.map(String)
      : [NO_OWNER_AGENT];

  const isStaff = user?.role === UserRole.COORDINATOR || user?.role === UserRole.ADMIN;
  const roleDefaultEngagements = isMyVolunteers
    ? EMPTY_LIST
    : isAgent
      ? DEFAULT_NGO_VOLUNTEER_ENGAGEMENTS
      : isStaff
        ? DEFAULT_STAFF_VOLUNTEER_ENGAGEMENTS
        : EMPTY_LIST;

  const { cardsFilter, defaultAppliedRef, defaultEngagements, serializeWithDefaultMarker } = usePrefillFilters({
    searchParams,
    apiFilterOptions,
    defaultCardsFilter: defaultVolunteerCardsFilter,
    filterConfigs: volunteerFilterConfigs,
    deserializeFilters: deserializeVolunteerFilters,
    serializeFilters,
    defaultEngagements: DEFAULT_VOLUNTEER_ENGAGEMENTS,
    roleDefaultEngagements,
    skipDefaults: Boolean(opportunityId || isExplicitEngagementClear),
    isReady: Boolean(user),
  });

  const importAgent =
    importTarget ??
    (pickedProjectId && memberAgentIds.includes(pickedProjectId) ? pickedProjectId : undefined) ??
    memberAgentIds[0];
  const importAgentOptions = sortAgentOptions(memberAgentIds, currentAgents);
  const importAgentTitle = importAgentOptions.find(({ id }) => id === importAgent)?.title;
  const exportAgents = exportAgentIds(projectId, memberAgentIds, directTraegerId);
  const handleExport = () => {
    const { listFilter } = buildVolunteerListFilter({
      filter: cardsFilter,
      apiFilterOptions,
      opportunityId,
      ownerAgents,
      defaultEngagements,
    });
    exportAgents.forEach((agentId) =>
      exportCsv({
        apiPath: `${apiPathAgent}/${agentId}/volunteer/export`,
        filename: `volunteers-agent-${agentId}.csv`,
        params: {
          sortOrder,
          language: i18n.language as Lang,
          filter: getReducedFilter(listFilter) as ApiVolunteerListFilter,
        },
      }),
    );
  };

  const tabs = !user
    ? []
    : [
        t("dashboard.volunteers.tabs.tab1"),
        t("dashboard.volunteers.tabs.tab2"),
        t("dashboard.opportunities.tabs.tab3"),
      ];
  const urlViewParam = searchParams.get("view");
  const VIEW_MODE_BY_TAB = [ViewMode.LIST, ViewMode.CARDS, ViewMode.MAP];
  const isMobileUser = screenType === ScreenTypes.MOBILE && Boolean(user);
  const defaultTabIndex = isMobileUser ? 1 : 0;
  const foundIndex = VIEW_MODE_BY_TAB.findIndex((mode) => mode === urlViewParam);
  const selectedTabIndex = foundIndex === -1 ? defaultTabIndex : foundIndex;
  const viewMode = VIEW_MODE_BY_TAB[selectedTabIndex];

  const pushFilterUrl = (params: URLSearchParams | string) => {
    const query = params.toString();
    router.push(query ? pathname + questionMark + query : pathname, { scroll: false });
  };

  const handleSearchInputChange = (searchInput: string) => {
    handleFilterUpdate((prev) => ({ ...prev, [QueryParamsKeys.SEARCH]: searchInput }));
  };

  const handleSuggestionPick = (suggestion: ApiSearchSuggestion) => {
    if (!suggestion.filterKey && suggestion.id) {
      const params = opportunityId ? `?opportunity=${opportunityId}` : "";
      router.push(`${ROUTES.volunteerDetail(i18n.language, suggestion.id)}${params}`);
      return;
    }
    handleFilterUpdate((prev) => applySearchSuggestion(volunteerFilterConfigs, prev, suggestion, apiFilterOptions));
  };

  const handleSortChange = (sortOrder: string) => {
    setSortOrder(sortOrder as SortOrder);
  };

  const handleTabChange = (index: number, searchInput?: string) => {
    const targetViewMode = VIEW_MODE_BY_TAB[index] ?? ViewMode.LIST;

    const params = createViewFilterParams(searchParams, targetViewMode, searchInput);

    router.push(pathname + questionMark + params.toString(), { scroll: false });
  };

  const handleFilterUpdate = (
    newFilter: VolunteerCardsFilter | ((prev: VolunteerCardsFilter) => VolunteerCardsFilter),
  ) => {
    defaultAppliedRef.current = true;
    const updatedFilter = typeof newFilter === "function" ? newFilter(cardsFilter) : newFilter;

    pushFilterUrl(serializeWithDefaultMarker(updatedFilter));
  };

  const handleRemoveOpportunityFilter = () => {
    const wasPrefilled = searchParams.has(PREFILLED_PARAM);
    const cleared = wasPrefilled ? getClearFilter(cardsFilter) : clearCommutePrefill(cardsFilter);
    if (wasPrefilled) {
      roleDefaultEngagements.forEach((engagement) => {
        cleared[QueryParamsKeys.ENGAGEMENT][engagement] = true;
      });
    }
    const params = new URLSearchParams(serializeFilters(cleared, searchParams));
    params.delete("opportunity");
    params.delete(PREFILLED_PARAM);
    pushFilterUrl(params);
  };

  const handleClearFilter = (filterKey: string, parentKey?: string) => {
    defaultAppliedRef.current = true;
    const cleared =
      filterKey === QueryParamsKeys.COMMUTE_OPPORTUNITY_ID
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

  useEffect(() => {
    if (!user || !opportunityId || !opportunityFilter || !apiFilterOptions) return;
    if (prefilledForRef.current === opportunityId) return;
    prefilledForRef.current = opportunityId;
    if (hasFilterParams(searchParams, Object.keys(volunteerFilterConfigs))) return;

    const isAccompanying = opportunityFilter.volunteerType === ProfileVolunteeringType.ACCOMPANYING;
    const needsRefugeeLanguage =
      isAccompanying || opportunityFilter.volunteerType === ProfileVolunteeringType.REGULAR_ACCOMPANYING;
    const languages = opportunityFilter.languages.filter(({ purpose = LangPurpose.GENERAL }) =>
      needsRefugeeLanguage
        ? purpose === LangPurpose.RECIPIENT || purpose === LangPurpose.TRANSLATION
        : purpose === LangPurpose.GENERAL,
    );
    const prefilled = applyMatchingPrefill(
      withOptionFilters(volunteerFilterConfigs, defaultVolunteerCardsFilter, apiFilterOptions),
      {
        districtIds: opportunityFilter.districtIds,
        languages,
        availability: isAccompanying ? [] : opportunityFilter.availability,
        appointmentDate: isAccompanying ? opportunityFilter.appointmentDate : null,
        appointmentTime: isAccompanying ? opportunityFilter.appointmentTime : null,
        hasCommuteSource: user.role === UserRole.COORDINATOR || user.role === UserRole.ADMIN,
        maxCommuteMinutes: DEFAULT_MAX_COMMUTE_MINUTES,
      },
      { district: apiFilterOptions.district, language: apiFilterOptions.language },
    );
    prefilled[QueryParamsKeys.ENGAGEMENT][VolunteerStateEngagementType.AVAILABLE] = true;
    router.replace(pathname + questionMark + withPrefilledMarker(serializeFilters(prefilled, searchParams)));
  }, [apiFilterOptions, opportunityFilter, opportunityId, pathname, router, searchParams, user]);

  const handleScopeChange = (nextScope: string) => {
    if (nextScope === scope) return;
    const params = new URLSearchParams();
    const view = searchParams.get("view");
    if (view) params.set("view", view);
    if (nextScope === VolunteerScope.NEED4DEED) params.set(SCOPE_PARAM, nextScope);
    defaultAppliedRef.current = false;
    pushFilterUrl(params);
  };

  useEffect(() => {
    if (!isAgent || isMyVolunteers || !searchParams.has(QueryParamsKeys.SEARCH)) return;

    const params = new URLSearchParams(searchParams.toString());
    params.delete(QueryParamsKeys.SEARCH);
    router.replace(pathname + questionMark + params.toString());
  }, [isAgent, isMyVolunteers, pathname, router, searchParams]);

  const activeFilters = createSelectedFilterItemsAsFlatArray(cardsFilter, handleFilterUpdate, t);
  const exportScope = volunteerExportScope(
    exportAgents,
    projectId,
    directTraegerId,
    (agentId) =>
      readableAgentOptions.find(({ id }) => id === agentId)?.title ||
      user?.agentMemberships?.find((membership) => membership.agentId === agentId)?.agentTitle ||
      importAgentOptions.find(({ id }) => id === agentId)?.title ||
      String(agentId),
  );
  const hasEngagementFilter = Object.values(cardsFilter[QueryParamsKeys.ENGAGEMENT] ?? {}).some(Boolean);
  const defaultEngagementFilter =
    hasEngagementFilter || defaultEngagements.length === 0
      ? []
      : [
          {
            label: defaultEngagements
              .map((engagement) => t(`dashboard.volunteers.filters.engagement.${engagement}`))
              .join(", "),
            group: t("dashboard.volunteers.filters.engagement.header"),
          },
        ];
  const exportCriteria = volunteerExportCriteria({
    filters: [
      ...defaultEngagementFilter,
      ...activeFilters.map((item) => ({
        label: String(item.label ?? ""),
        group: "group" in item && item.group ? String(item.group) : undefined,
      })),
    ],
    search: cardsFilter.search,
    opportunity: opportunityId ? (opportunityFilter?.name ?? `#${opportunityId}`) : undefined,
  });
  const confirmExport = () => {
    setIsExportConfirmOpen(false);
    handleExport();
  };

  if (isUserLoading) {
    return (
      <DashboardLayout>
        <DashboardListLoading />
      </DashboardLayout>
    );
  }

  if (isUserError || !user) {
    return (
      <DashboardLayout>
        <VolunteersContainer role="alert">
          <ErrorMessage message={t("message.errorGeneric")} />
          <Button
            text={t("dashboard.volunteers.retry")}
            onClick={() => queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY })}
          />
        </VolunteersContainer>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <VolunteersContainer>
        <CardsHeader
          header={t("dashboard.volunteers.volunteers")}
          headlineOptions={
            isAgent
              ? [
                  { key: VolunteerScope.MINE, label: t("dashboard.volunteers.myVolunteers") },
                  { key: VolunteerScope.NEED4DEED, label: t("dashboard.volunteers.need4deedVolunteers") },
                ]
              : undefined
          }
          selectedHeadline={scope}
          onHeadlineChange={handleScopeChange}
          subheader={isAgent && !isMyVolunteers ? t("dashboard.volunteers.askNeed4deedToContact") : undefined}
          resultCounter={numOfVols}
          resultText={t("dashboard.home.sidebar.volunteers")}
          tabs={tabs}
          selectedTabIndex={selectedTabIndex}
          setSelectedTabIndex={handleTabChange}
          showSort={viewMode !== ViewMode.MAP}
          filtersContent={
            <FiltersContent
              setFilter={handleFilterUpdate}
              filter={cardsFilter}
              viewMode={viewMode}
              isMatchMode={!!opportunityId}
            />
          }
          onSearchInputChange={handleSearchInputChange}
          searchValue={cardsFilter.search}
          searchScope={SearchScope.VOLUNTEER}
          onSuggestionPick={handleSuggestionPick}
          showSearch={!isAgent || isMyVolunteers}
          sortOrder={sortOrder}
          onSortOrderChange={handleSortChange}
          activeFilters={activeFilters}
          onClearAllFilters={handleClearAllFilters}
          onClearFilter={handleClearFilter}
          entityFilter={
            opportunityFilter ? { ...opportunityFilter, onRemove: handleRemoveOpportunityFilter } : undefined
          }
        />
        {isMyVolunteers && (
          <ToolbarRow>
            {!isMapView && <ProjectPicker />}
            <ExportSlot>
              <ToolbarActions>
                {importAgent && (
                  <TextButton type="button" onClick={() => setIsImportOpen(true)}>
                    {t("dashboard.volunteers.importVolunteers")}
                  </TextButton>
                )}
                <CsvExportButton
                  onClick={() => setIsExportConfirmOpen(true)}
                  disabled={isExporting || exportAgents.length === 0}
                />
              </ToolbarActions>
            </ExportSlot>
          </ToolbarRow>
        )}
        <ContentRow>
          <VolunteerListController
            setNumOfVols={setNumOfVols}
            sortOrder={sortOrder}
            filter={cardsFilter}
            setFilter={handleFilterUpdate}
            apiFilterOptions={apiFilterOptions}
            opportunityId={opportunityId}
            viewMode={viewMode}
            opportunityFilter={opportunityFilter}
            defaultEngagements={defaultEngagements}
            ownerAgents={ownerAgents}
          />
        </ContentRow>
      </VolunteersContainer>
      {isExportConfirmOpen && (
        <ConfirmationDialog
          title={t("dashboard.volunteers.exportConfirm.title")}
          message={t(`dashboard.volunteers.exportConfirm.scope.${exportScope.kind}`, exportScope)}
          confirmText={t("dashboard.volunteers.exportConfirm.confirm")}
          cancelText={t("dashboard.volunteers.exportConfirm.cancel")}
          onCancel={cancelExport}
          onConfirm={confirmExport}
        >
          {exportCriteria.length === 0 ? (
            <ExportCriteriaNote>{t("dashboard.volunteers.exportConfirm.noCriteria")}</ExportCriteriaNote>
          ) : (
            <div>
              <ExportCriteriaNote>{t("dashboard.volunteers.exportConfirm.criteria")}</ExportCriteriaNote>
              <ExportCriteriaList>
                {exportCriteria.map(({ key, value }) => (
                  <li key={`${key}-${value}`}>{t(`dashboard.volunteers.exportConfirm.criterion.${key}`, { value })}</li>
                ))}
              </ExportCriteriaList>
            </div>
          )}
        </ConfirmationDialog>
      )}
      {isImportOpen && importAgent && (
        <Modal isOpen onClose={closeImport} closeOnOutsideClick={false}>
          <ModalHeader>
            <CloseButton type="button" onClick={closeImport} disabled={isImporting}>
              <XIcon size={20} aria-hidden="true" />
              {t("dashboard.volunteers.closeImport")}
            </CloseButton>
          </ModalHeader>
          {importAgentOptions.length > 1 && (
            <Select
              aria-label={t("dashboard.volunteers.importTarget")}
              disabled={isImporting}
              value={importAgent}
              onChange={(event) => setImportTarget(Number(event.target.value))}
            >
              {importAgentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </Select>
          )}
          <VolunteerImport
            key={importAgent}
            agentId={importAgent}
            agentTitle={importAgentTitle}
            onPendingChange={handleImportPending}
          />
        </Modal>
      )}
    </DashboardLayout>
  );
}

export default Volunteers;

const ToolbarActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-16);
`;

const TextButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  color: inherit;
  text-decoration: underline;
  cursor: pointer;
`;

const VolunteersContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--dashboard-volunteers-container-gap);
`;

const ContentRow = styled.div`
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: var(--dashboard-volunteers-container-gap);

  @media (max-width: 1023px) {
    flex-wrap: wrap;
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-bottom: var(--spacing-8);
`;

const CloseButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-4);
  background: none;
  border: none;
  padding: var(--spacing-8);
  color: inherit;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

const ExportCriteriaNote = styled.p`
  margin: 0;
`;

const ExportCriteriaList = styled.ul`
  margin: var(--spacing-8) 0 0;
  padding-left: var(--spacing-24);
`;
