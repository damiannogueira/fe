import {
  ApiLanguage,
  ApiOptionLists,
  LangPurpose,
  OptionById,
  OptionItem,
  QueryParamsKeys,
  SortOrder,
} from "need4deed-sdk";
import { ReadonlyURLSearchParams } from "next/navigation";
import { deserializeSelectionFilters, serializeSelectionFilters } from "../common/CardsFilter/selectionFilters";
import { deserializeCommutePrefill, serializeCommutePrefill } from "../common/CardsFilter/matchingPrefill";
import { AvailabilityKeys, AvailabilitySubKeys, SEPARATOR } from "./Filters/constants";
import { opportunityFilterConfigs } from "./Filters/config";
import { OpportunityCardsFilter } from "./Filters/types";
import { format } from "date-fns";
import { dateFromDateTimeUTCStrings } from "@/utils";
import { TFunction } from "i18next";
import { ApiVolunteerOpportunityGetList } from "need4deed-sdk";

type Availability = ApiVolunteerOpportunityGetList["availability"];

interface SerializeFiltersOptions {
  serializeToIDs?: boolean;
  apiFilterOptions?: ApiOptionLists;
  commuteSourceId?: string;
}

export const SORT_PARAM = "sort";
export const DEFAULT_SORT_ORDER: string = SortOrder.NewToOld;

export const APPOINTMENT_SORT_VALUES = ["appointment-proximal", "appointment-distant"] as const;
export type AppointmentSort = (typeof APPOINTMENT_SORT_VALUES)[number];

export function isAppointmentSort(sort: string): sort is AppointmentSort {
  return (APPOINTMENT_SORT_VALUES as readonly string[]).includes(sort);
}

const VALID_SORT_VALUES: string[] = [SortOrder.NewToOld, SortOrder.OldToNew, ...APPOINTMENT_SORT_VALUES];

export function parseSortParam(value: string | null): string {
  return value && VALID_SORT_VALUES.includes(value) ? value : DEFAULT_SORT_ORDER;
}

export function serializeOpportunityFilters(
  filter: OpportunityCardsFilter,
  searchParams?: ReadonlyURLSearchParams,
  asString?: true,
  options?: SerializeFiltersOptions,
): string;
export function serializeOpportunityFilters(
  filter: OpportunityCardsFilter,
  searchParams: ReadonlyURLSearchParams | undefined,
  asString: false,
  options?: SerializeFiltersOptions,
): URLSearchParams;
export function serializeOpportunityFilters(
  filter: OpportunityCardsFilter,
  searchParams?: ReadonlyURLSearchParams,
  asString = true,
  options?: SerializeFiltersOptions,
): string | URLSearchParams {
  const params = new URLSearchParams(searchParams);
  params.delete("page");

  if (filter.search) params.set(QueryParamsKeys.SEARCH, filter.search);
  else params.delete(QueryParamsKeys.SEARCH);

  serializeSelectionFilters(opportunityFilterConfigs, filter, params, options);
  serializeCommutePrefill(filter, params, QueryParamsKeys.COMMUTE_VOLUNTEER_ID, options?.commuteSourceId);

  params.delete(QueryParamsKeys.AVAILABILITY);
  Object.entries(filter.availability).forEach(([key, subSlot]) => {
    const availabilityKey = key as AvailabilityKeys;
    Object.entries(subSlot).forEach(([slot, value]) => {
      if (value) {
        params.append(QueryParamsKeys.AVAILABILITY, `${availabilityKey}${SEPARATOR}${slot}`);
      }
    });
  });

  return asString ? params.toString() : params;
}

export function deserializeOpportunityFilters(
  filter: OpportunityCardsFilter,
  searchParams: ReadonlyURLSearchParams,
): OpportunityCardsFilter {
  const newFilter: OpportunityCardsFilter = structuredClone(filter);

  const search = searchParams.get(QueryParamsKeys.SEARCH);
  if (search !== null) newFilter.search = search;

  deserializeSelectionFilters(opportunityFilterConfigs, newFilter, searchParams);
  deserializeCommutePrefill(newFilter, searchParams, QueryParamsKeys.COMMUTE_VOLUNTEER_ID);

  const queryAvailability = searchParams.getAll(QueryParamsKeys.AVAILABILITY);
  queryAvailability.forEach((item) => {
    const [firstKey, secondKey] = item.split(SEPARATOR);
    const avKey = firstKey as AvailabilityKeys;
    const avSubKey = secondKey as AvailabilitySubKeys;
    const subFilter = newFilter.availability[avKey] as Record<AvailabilitySubKeys, boolean>;
    if (subFilter && subFilter[avSubKey] !== undefined) {
      subFilter[avSubKey] = true;
    }
  });

  return newFilter;
}

export function getLanguagesByPurpose(languages: ApiLanguage[] | undefined, purpose: LangPurpose) {
  if (!languages) return "";
  return languages
    .filter((lang) => lang.purpose === purpose)
    .map((lang) => lang.title)
    .join(", ");
}

export function getOpportunityDisplayLanguages(languages: ApiLanguage[] | undefined) {
  if (!languages) return "";

  return Array.from(
    new Set(
      [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION, LangPurpose.GENERAL].flatMap((purpose) =>
        languages.filter((language) => language.purpose === purpose).map((language) => language.title),
      ),
    ),
  ).join(", ");
}

export function getDistrictTitle(
  district: ApiVolunteerOpportunityGetList["district"],
  districtsList: OptionItem[] | undefined,
): string | null {
  if (district?.id == null || !districtsList?.length) return null;

  return districtsList.find((item) => String(item.id) === String(district.id))?.title ?? null;
}

export function getOptionTitles(items: OptionById[] | undefined): string[] {
  if (!items || !Array.isArray(items)) return [];
  return items.map((item) => (typeof item.title === "string" ? item.title : "")).filter(Boolean);
}

function cleanActivityTitle(title: string): string {
  return title
    .replace(/^Begleitung:\s*/i, "")
    .replace(/\*\s*$/, "")
    .trim();
}

export function getActivityTitles(activities: OptionById[], activityList: OptionItem[] | undefined): string[] {
  if (!activities?.length || !activityList?.length) return [];
  const activityMap = new Map(activityList.map((item) => [String(item.id), item.title]));
  return activities
    .map((act) => activityMap.get(String(act.id)))
    .filter((title): title is string => Boolean(title))
    .map(cleanActivityTitle);
}

export function formatAccompanyingDate(details?: {
  appointmentDate?: string | null;
  appointmentTime?: string | null;
}): string | null {
  if (!details?.appointmentDate) return null;

  const dateTime = dateFromDateTimeUTCStrings(details.appointmentDate, details.appointmentTime ?? undefined);
  if (dateTime) return format(dateTime, "dd.MM.yyyy HH:mm");

  const date = new Date(details.appointmentDate);
  return isNaN(date.getTime()) ? details.appointmentDate : format(date, "dd.MM.yyyy");
}

export function formatSchedule(availability: Availability, t: TFunction): string {
  if (!availability?.length) return "—";

  const groups = new Map<string, string[]>();
  for (const a of availability) {
    if (!a.day) continue;
    const day =
      a.day === "occasionally"
        ? t("dashboard.volunteers.filters.preferredAv.occasional.header")
        : t(`dashboard.volunteers.filters.preferredAv.days.${a.day}`);
    const time = a.daytime || "";
    if (!groups.has(time)) groups.set(time, []);
    groups.get(time)!.push(day);
  }

  return Array.from(groups.entries())
    .map(([time, days]) => {
      if (time === "weekdays" || time === "weekends") return t(`form.schedule.${time}`);
      const d = days.join(" & ");
      return time ? `${d}, ${time}` : d;
    })
    .join("; ");
}

export const abbreviateDistrict = (district: string | null) => {
  if (!district) return "-";
  if (district?.includes("-")) {
    const abbreviation = district
      .split("-")
      .filter((word) => word.trim())
      .map((word) => word.trim()[0])
      .join("-");
    return abbreviation.toUpperCase();
  }
  return district;
};
