import { Fragment, KeyboardEvent, ReactNode, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiSearchSuggestion, SearchScope, SearchSuggestionCategory } from "need4deed-sdk";
import { useGetQuery } from "@/hooks";
import { apiPathSearchSuggest } from "@/config/constants";
import { AutocompleteContainer, AutocompleteRow } from "../../Profile/sections/Comments/common/styles";

import { Paragraph } from "../../../styled/text";
import type { SearchHandle } from "../../../core/common/Search";
import { Search } from "../../../core/common";
import FiltersButton from "./FiltersButton";
import Filters from "../CardsFilter/Filters";
import Results from "./Results";
import SortBy, { OnChangeSortOrder, SortOption } from "./SortBy";
import { XIcon } from "@phosphor-icons/react";
import { FilterItem } from "../CardsFilter/types";
import { EntityFilterChip } from "./EntityFilterChip";
import {
  ClearAllButton,
  FilterControls,
  HeaderContainer,
  HeaderFilterItem,
  HeaderFilterItemContainer,
  HeaderTitleRow,
  HyphenatedHeading2,
  SearchBarSectionContainer,
  SearchField,
  TabHeading,
  Tabs,
  TabsSearchBarContainer,
  RemoveFilterButton,
} from "./styles";

const SUGGESTION_CATEGORY_LABEL: Record<SearchSuggestionCategory, string> = {
  [SearchSuggestionCategory.NAME]: "dashboard.volunteers.table.name",
  [SearchSuggestionCategory.CONTACT]: "website.footer.contact",
  [SearchSuggestionCategory.DISTRICT]: "dashboard.volunteers.filters.district",
  [SearchSuggestionCategory.LANGUAGE]: "dashboard.volunteers.filters.languages",
  [SearchSuggestionCategory.SKILL]: "dashboard.volunteers.filters.skills",
  [SearchSuggestionCategory.ACTIVITY]: "dashboard.volunteers.filters.activities",
  [SearchSuggestionCategory.TYPE]: "dashboard.agents.filters.type.header",
  [SearchSuggestionCategory.STATUS]: "dashboard.agents.filters.engagementStatus.header",
  [SearchSuggestionCategory.NGO]: "dashboard.opportunities.table.agentName",
  [SearchSuggestionCategory.TEXT]: "dashboard.agents.card.search",
};

const MIN_SUGGEST_LENGTH = 2;

export type HeadlineOption = {
  key: string;
  label: string;
};

export type EntityFilter = {
  name: string;
  avatarUrl?: string;
  onRemove: () => void;
};

type Props = {
  header: string;
  resultCounter: number;
  resultText: string;
  onSearchInputChange: (input: string) => void;
  searchValue: string;
  searchPlaceholder?: string;
  tabs: string[];
  selectedTabIndex: number;
  setSelectedTabIndex: (index: number, searchInput?: string) => void;
  filtersContent: ReactNode;
  showSort: boolean;
  sortOrder: string;
  onSortOrderChange?: OnChangeSortOrder;
  extraSortOptions?: SortOption[];
  activeFilters: FilterItem[];
  onClearAllFilters?: () => void;
  onClearFilter: (filter: string, parentKey?: string) => void;
  entityFilter?: EntityFilter;
  showSearch?: boolean;
  showListControls?: boolean;
  headerAction?: ReactNode;
  headlineOptions?: HeadlineOption[];
  selectedHeadline?: string;
  onHeadlineChange?: (key: string) => void;
  subheader?: string;
  searchScope?: SearchScope;
  onSuggestionPick?: (suggestion: ApiSearchSuggestion) => void;
};

export default function CardsHeader({
  header,
  resultCounter,
  resultText,
  onSearchInputChange,
  searchValue,
  searchPlaceholder,
  selectedTabIndex,
  setSelectedTabIndex,
  tabs,
  filtersContent,
  showSort,
  sortOrder,
  onSortOrderChange,
  extraSortOptions,
  activeFilters,
  onClearAllFilters,
  onClearFilter,
  entityFilter,
  showSearch = true,
  showListControls = true,
  headerAction,
  headlineOptions,
  selectedHeadline,
  onHeadlineChange,
  subheader,
  searchScope,
  onSuggestionPick,
}: Props) {
  const { t } = useTranslation();
  const filtersId = useId();
  const search = useRef<SearchHandle>(null);
  const filtersButton = useRef<HTMLButtonElement>(null);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const suggestQuery = searchScope && isSuggestOpen ? searchValue.trim() : "";
  const isSuggesting = suggestQuery.length >= MIN_SUGGEST_LENGTH;
  const { data: suggestions } = useGetQuery<ApiSearchSuggestion[]>({
    queryKey: ["search-suggest", searchScope ?? "", suggestQuery],
    apiPath: `${apiPathSearchSuggest}?${new URLSearchParams({ scope: searchScope ?? "", q: suggestQuery })}`,
    enabled: isSuggesting,
    toastOnError: false,
  });
  const shownSuggestions = isSuggesting ? (suggestions ?? []) : [];

  const handleSearchChange = (input: string) => {
    setIsSuggestOpen(true);
    setActiveSuggestion(-1);
    onSearchInputChange(input);
  };

  const pickSuggestion = (suggestion: ApiSearchSuggestion) => {
    search.current?.takeInputValue();
    setIsSuggestOpen(false);
    setActiveSuggestion(-1);
    onSuggestionPick?.(suggestion);
  };

  const handleSuggestKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = shownSuggestions.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!count) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveSuggestion(activeSuggestion < 0 && step < 0 ? count - 1 : (activeSuggestion + step + count) % count);
      return;
    }
    if (event.key === "Escape") setIsSuggestOpen(false);
    if (event.key !== "Enter") return;
    const active = shownSuggestions[activeSuggestion];
    if (active) return pickSuggestion(active);
    const input = search.current?.takeInputValue();
    setIsSuggestOpen(false);
    if (input !== undefined) onSearchInputChange(input);
  };

  useEffect(() => {
    if (!showListControls) setIsFiltersOpen(false);
  }, [showListControls]);

  return (
    <HeaderContainer>
      <HeaderTitleRow>
        {headlineOptions?.length ? (
          <Tabs role="tablist">
            {headlineOptions.map((option) => (
              <TabHeading
                type="button"
                role="tab"
                key={option.key}
                aria-selected={selectedHeadline === option.key}
                $isSelected={selectedHeadline === option.key}
                onClick={() => onHeadlineChange?.(option.key)}
              >
                <HyphenatedHeading2 as="span">{option.label}</HyphenatedHeading2>
              </TabHeading>
            ))}
          </Tabs>
        ) : (
          <HyphenatedHeading2>{header}</HyphenatedHeading2>
        )}
        {headerAction}
      </HeaderTitleRow>
      {subheader && <Paragraph>{subheader}</Paragraph>}

      <TabsSearchBarContainer>
        <Tabs role="tablist">
          {tabs.map((tab, index) => (
            <TabHeading
              type="button"
              role="tab"
              aria-selected={selectedTabIndex === index}
              key={tab}
              onClick={() => setSelectedTabIndex(index, search.current?.takeInputValue())}
              $isSelected={selectedTabIndex === index}
            >
              {tab}
            </TabHeading>
          ))}
        </Tabs>

        <FilterControls>
          <SearchBarSectionContainer>
            {showSearch && (
              <SearchField
                onKeyDown={searchScope ? handleSuggestKeyDown : undefined}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setIsSuggestOpen(false);
                }}
              >
                <Search
                  ref={search}
                  placeHolder={searchPlaceholder ?? `${t("dashboard.searchPlaceHolder")}...`}
                  onInputChange={handleSearchChange}
                  width="100%"
                  backgroundColor="var(--color-magnolia-light)"
                  value={searchValue}
                />
                {shownSuggestions.length > 0 && (
                  <AutocompleteContainer
                    role="listbox"
                    aria-label={t("dashboard.agents.card.search")}
                    style={{ left: 0, right: 0 }}
                  >
                    {shownSuggestions.map((suggestion, index) => (
                      <Fragment key={`${suggestion.category}-${suggestion.id ?? suggestion.label}`}>
                        {suggestion.category !== shownSuggestions[index - 1]?.category && (
                          <Paragraph
                            aria-hidden
                            fontWeight="var(--font-weight-semibold)"
                            fontSize="var(--tag-autocomplete-font-size)"
                          >
                            {t(SUGGESTION_CATEGORY_LABEL[suggestion.category])}
                          </Paragraph>
                        )}
                        <AutocompleteRow
                          role="option"
                          aria-selected={index === activeSuggestion}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => pickSuggestion(suggestion)}
                          style={
                            index === activeSuggestion
                              ? { backgroundColor: "var(--editableField-optionRow-selectedBg)" }
                              : undefined
                          }
                        >
                          {suggestion.label}
                        </AutocompleteRow>
                      </Fragment>
                    ))}
                  </AutocompleteContainer>
                )}
              </SearchField>
            )}
            {showListControls && (
              <FiltersButton
                panelId={filtersId}
                isFiltersOpen={isFiltersOpen}
                onToggle={(event) => {
                  filtersButton.current = event.currentTarget;
                  setIsFiltersOpen((open) => !open);
                }}
              />
            )}
            {showListControls && showSort && (
              <SortBy sortOrder={sortOrder} onChange={onSortOrderChange} extraOptions={extraSortOptions} />
            )}
          </SearchBarSectionContainer>

          {showListControls && (
            <Filters
              id={filtersId}
              isOpen={isFiltersOpen}
              onClose={() => {
                setIsFiltersOpen(false);
                filtersButton.current?.focus();
              }}
            >
              {filtersContent}
            </Filters>
          )}
        </FilterControls>

        <Results counter={resultCounter} text={resultText} />

        <HeaderFilterItemContainer>
          {entityFilter && (
            <EntityFilterChip
              name={entityFilter.name}
              avatarUrl={entityFilter.avatarUrl}
              onRemove={entityFilter.onRemove}
            />
          )}
          {activeFilters.map((f) => (
            <HeaderFilterItem key={JSON.stringify([f.parentKey, f.keyValue])}>
              <Paragraph
                color="var(--color-midnight)"
                fontSize="var(--cards-header-filter-item-font-size)"
                fontWeight="var(--cards-header-filter-item-font-weight)"
              >
                {f.label}
              </Paragraph>
              <RemoveFilterButton
                type="button"
                aria-label={t("dashboard.filters.remove", { label: f.label })}
                onClick={() => onClearFilter(f.keyValue, f.parentKey)}
              >
                <XIcon size={20} aria-hidden />
              </RemoveFilterButton>
            </HeaderFilterItem>
          ))}
          {activeFilters.length > 0 && onClearAllFilters && (
            <ClearAllButton type="button" onClick={onClearAllFilters}>
              <Paragraph
                color="var(--color-midnight)"
                fontSize="var(--filters-clear-all-button-text-font-size)"
                fontWeight="var(--filters-clear-all-button-text-font-weight)"
              >
                {t("dashboard.filters.clearAll")}
              </Paragraph>
            </ClearAllButton>
          )}
        </HeaderFilterItemContainer>
      </TabsSearchBarContainer>
    </HeaderContainer>
  );
}
