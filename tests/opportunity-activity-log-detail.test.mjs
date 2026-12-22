import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import i18next from "i18next";
import { OpportunityVolunteerStatusType as Status } from "need4deed-sdk";
import { loadModule } from "./helpers/load-module.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dir = "src/components/Dashboard/Profile/sections/VolunteerActivityLog";

const { formatOpportunityActivityDetail } = loadModule(`${dir}/format-opportunity-activity-detail.ts`);

const translations = (lng) =>
  JSON.parse(fs.readFileSync(path.join(root, "public/locales", lng, "translations.json"), "utf8"));

const i18n = i18next.createInstance();
await i18n.init({
  resources: { en: { translation: translations("en") }, de: { translation: translations("de") } },
  lng: "en",
  interpolation: { escapeValue: false },
  showSupportNotice: false,
});

const DETAIL = "Volunteer #5 linked as opp-matched.";
const entry = (match) => ({ detail: DETAIL, match: { volunteerId: 5, ...match } });

test("formats match entries in en and de with status labels", () => {
  const cases = [
    [
      { kind: "linked", to: Status.PENDING },
      "Volunteer #5 linked as Pending",
      "Ehrenamtliche*r #5 verknüpft als Angefragt",
    ],
    [{ kind: "linked" }, "Volunteer #5 linked", "Ehrenamtliche*r #5 verknüpft"],
    [
      { kind: "removed", from: Status.PAST },
      "Volunteer #5 removed (was Past)",
      "Ehrenamtliche*r #5 entfernt (war Vergangen)",
    ],
    [
      { kind: "status-changed", from: Status.MATCHED, to: Status.ACTIVE },
      "Volunteer #5: Matched → Active",
      "Ehrenamtliche*r #5: Zugeordnet → Aktiv",
    ],
    [
      { kind: "status-changed", to: Status.ACTIVE },
      "Volunteer #5: status changed to Active",
      "Ehrenamtliche*r #5: Status geändert zu Aktiv",
    ],
  ];
  for (const [match, en, de] of cases) {
    assert.equal(formatOpportunityActivityDetail(entry(match), i18n.getFixedT("en")), en);
    assert.equal(formatOpportunityActivityDetail(entry(match), i18n.getFixedT("de")), de);
  }
});

test("names a volunteer without an id as one of another organisation", () => {
  const match = { kind: "linked", to: Status.MATCHED };
  assert.equal(
    formatOpportunityActivityDetail({ detail: DETAIL, match }, i18n.getFixedT("en")),
    "Volunteer of another organisation linked as Matched",
  );
  assert.equal(
    formatOpportunityActivityDetail({ detail: DETAIL, match }, i18n.getFixedT("de")),
    "Ehrenamtliche*r einer anderen Einrichtung verknüpft als Zugeordnet",
  );
});

test("shows the raw detail without a match or with an unknown kind", () => {
  const t = i18n.getFixedT("en");
  assert.equal(formatOpportunityActivityDetail({ detail: "Details updated." }, t), "Details updated.");
  assert.equal(formatOpportunityActivityDetail(entry({ kind: "replaced" }), t), DETAIL);
});

test("every opportunity match key exists in en and de", () => {
  for (const lng of ["en", "de"]) {
    const keys = translations(lng).dashboard.opportunityActivityLog;
    for (const key of ["volunteer", "linked", "linkedAs", "removed", "statusChanged", "statusChangedFrom"]) {
      assert.ok(keys[key], `${lng}: dashboard.opportunityActivityLog.${key}`);
    }
    assert.ok(translations(lng).dashboard.opportunities.otherNgoVolunteer, `${lng}: otherNgoVolunteer`);
  }
});
