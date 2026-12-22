import { EntityType } from "@/components/Dashboard/Profile/types";
import { AgentRoleType, Endpoint, EntityTableName, Lang } from "need4deed-sdk";
export { AgentRoleType as AgentRoles } from "need4deed-sdk";
export const AGENT_ROLE_KEYS = Object.values(AgentRoleType) as AgentRoleType[];
export const tokenKey = "token";

type DistrictMapEntity = EntityTableName.AGENT | EntityTableName.OPPORTUNITY | EntityTableName.VOLUNTEER;

export const apiPrefix = "api";
export const apiPathVolunteer = `/${apiPrefix}/volunteer`;
export const apiPathComment = `/${apiPrefix}/comment`;
export const apiPathCommunication = `/${apiPrefix}/communication`;
export const apiPathAppreciation = `/${apiPrefix}/appreciation`;
export const apiPathActivityLog = `/${apiPrefix}/activity-log`;
export const apiPathPostcodeCheck = `/${apiPrefix}/postcode/check`;
export const apiPathEvent = `/${apiPrefix}/event`;
export const apiPathEventRegistration = `/${apiPrefix}/event-registration`;
export const eventRegisterAnchor = "register";
export const apiPathPost = `/${apiPrefix}/post`;
export const apiPathLogin = `/${apiPrefix}/auth/login`;
export const apiPathAuthRefresh = `/${apiPrefix}/auth/refresh`;
export const apiPathAuthLogout = `/${apiPrefix}/auth/logout`;
export const apiPathOpportunity = `/${apiPrefix}/opportunity`;
export const apiPathTranslation = `/${apiPrefix}/translation`;
export const apiPathAgent = `/${apiPrefix}/agent`;
export const apiPathAgentMe = `/${apiPrefix}/agent/me`;
export const apiPathAgentRegister = `/${apiPrefix}/agent/register`;
export const apiPathVolunteerRegister = `/${apiPrefix}/volunteer/register`;
export const apiPathVolunteerRegisterLink = `/${apiPrefix}${Endpoint.VOLUNTEER_REGISTER_LINK}`;
export const apiPathAgentMembership = `/${apiPrefix}/agent/membership`;
export const apiPathOption = `/${apiPrefix}/option`;
export const apiPathOpportunityVolunteer = `/${apiPrefix}/opportunity-volunteer`;
export const apiPathUser = `/${apiPrefix}/user`;
export const apiPathUserContact = `${apiPathUser}/contact`;
export const apiPathMe = `/${apiPrefix}/user/me`;
export const apiPathPerson = `/${apiPrefix}/person/`;
export const apiPathOrganization = `/${apiPrefix}/organization/`;
export const apiPathOrganizationMember = (organizationId: number | string) =>
  `${apiPathOrganization}${organizationId}/member`;
export const apiPathRequestPasswordReset = `/${apiPrefix}/auth/request-reset`;
export const apiPathPasswordReset = `/${apiPrefix}/auth/password-reset`;
export const apiPathTrustedDomain = `/${apiPrefix}/trusted-domain`;
export const apiPathStatistics = `/${apiPrefix}${Endpoint.STATISTICS}`;
export const apiPathSearchSuggest = `/${apiPrefix}${Endpoint.SEARCH_SUGGEST}`;
export const apiPathEmailTemplates = `/${apiPrefix}${Endpoint.ADMIN_EMAIL_TEMPLATE}`;
export const apiPathGroup = `/${apiPrefix}${Endpoint.GROUP}`;
export const apiPathDistrictGeometry = `/${apiPrefix}/district-geometry`;
export const apiPathCommute = (entityId: number, entity: EntityType) => `/${apiPrefix}/${entity}/${entityId}/commute`;
export const apiPathAggregateDistrict = (entity: DistrictMapEntity) => `/${apiPrefix}/${entity}/districts`;
export const apiPathDistrictMarker = (entity: DistrictMapEntity) => `/${apiPrefix}/${entity}/map`;
export const cacheTTL = 1000 * 60 * 5;

export const gdiBerlinRacApi =
  "https://gdi.berlin.de/services/wfs/gefluechtetenunterkuenfte?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=gefluechtetenunterkuenfte&OUTPUTFORMAT=application/json";

export enum ScreenTypes {
  MOBILE = "mobile",
  TABLET = "tablet",
  DESKTOP = "desktop",
}

export const screenSizeThresholds = {
  tablet: 768,
  desktop: 1440,
};

export const opportunityFieldStackingThreshold = 1024;
export const loginLayoutStackingThreshold = 1024;

export const videoGuideURL = "https://www.youtube.com/embed/tk5akHPd9oo?si=k01Klx7SxIWwKHO_&rel=0&autoplay=0";

export const eightDays = 1000 * 60 * 60 * 24 * 8;

export const phoneRegEx = /^([+]?[\s0-9]+)?(\d{3}|[(]?[0-9]+[)])?([-]?[\s]?[0-9])+$/;

export const n4dLanguageLocalStorageKey = "n4d-language";

export const eventsSectionContainerId = "events-section-container";

export const cloudfrontURL = process.env.NEXT_PUBLIC_CLOUDFRONT_URL ?? "https://cdn.need4deed.org/images";
export const siteURL = "https://www.need4deed.org";

export const minPLZGermany = 1067;
export const maxPLZGermany = 99998;

export const minPLZBerlin = 10115;
export const maxPLZBerlin = 14199;

export const COMMUTE_BATCH_SIZE = 20;

export const defaultAvatarURL = "head-silhouette.webp";
export const defaultAvatarVolunteerProfile = "all_genders_avatar.png";

export const DEFAULT_LEAFLET_ICON_URL = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png";

export const questionMark = "?";

export const supportedLangs = Object.values(Lang) as string[];

export const defaultRouteLang = Lang.EN;

export const langCookieName = "preferred-lang";

export const EMPTY_PLACEHOLDER_VALUE = "–";

export const PHONE_NUMBER_REGEX = /^[+\d\s\-()/]+$/;

export const REFRESH_TOKEN_MAX_AGE_S = 60 * 60 * 24 * 7;
export const AUTH_HINT_COOKIE_NAME = "is_logged_in";
export const AUTH_HINT_COOKIE_ATTRS = `path=/; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
export const AUTH_HINT_MAX_AGE = REFRESH_TOKEN_MAX_AGE_S;

export const USER_QUERY_KEY = ["user"];

export const TABLE_LIMIT = 20;
export const CARD_LIMIT = 12;
export const MAP_LIMIT = 50;

export const MAX_PAGE_LIMIT = 120;

export const REQUEST_SUGGEST_COMMENT_MARKER = "📩";

export const DEFAULT_MAX_COMMUTE_MINUTES = 30;

export const LOGIN_ERROR_KEYS: Record<number, string> = {
  400: "dashboard.login.errors.missingFields",
  401: "dashboard.login.errors.wrongCredentials",
  403: "dashboard.login.errors.inactive",
  404: "dashboard.login.errors.unknownEmail",
};

export const LOGIN_ERROR_TOAST_ID = "login-error";
