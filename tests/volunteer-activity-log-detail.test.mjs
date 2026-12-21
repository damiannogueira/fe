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

const { formatActivityDetail } = loadModule(`${dir}/format-activity-detail.ts`);

const translations = (lng) =>
  JSON.parse(fs.readFileSync(path.join(root, "public/locales", lng, "translations.json"), "utf8"));

const i18n = i18next.createInstance();
await i18n.init({
  resources: { en: { translation: translations("en") }, de: { translation: translations("de") } },
  lng: "en",
  interpolation: { escapeValue: false },
  showSupportNotice: false,
});

const DETAIL = "English detail sentence.";
const entry = (match) => ({ detail: DETAIL, match: { opportunityId: 7, opportunityTitle: "X", ...match } });

test("formats match entries in en and de with status labels", () => {
  const cases = [
    [
      { kind: "linked", opportunityTitle: "Kleiderkammer & Co", to: Status.PENDING, imported: false },
      'Linked to "Kleiderkammer & Co" as Pending',
      "Verknüpft mit „Kleiderkammer & Co“ als Angefragt",
    ],
    [{ kind: "linked", imported: false }, 'Linked to "X"', "Verknüpft mit „X“"],
    [
      { kind: "linked", to: Status.MATCHED, imported: true },
      'Linked to "X" as Matched (imported, date approximate)',
      "Verknüpft mit „X“ als Zugeordnet (importiert, Datum ungefähr)",
    ],
    [{ kind: "removed", from: Status.PAST }, 'Removed from "X" (was Past)', "Entfernt aus „X“ (war Vergangen)"],
    [
      { kind: "status-changed", from: Status.MATCHED, to: Status.ACTIVE },
      '"X": Matched → Active',
      "„X“: Zugeordnet → Aktiv",
    ],
    [{ kind: "status-changed", to: Status.ACTIVE }, '"X": status changed to Active', "„X“: Status geändert zu Aktiv"],
  ];
  for (const [match, en, de] of cases) {
    assert.equal(formatActivityDetail(entry(match), i18n.getFixedT("en")), en);
    assert.equal(formatActivityDetail(entry(match), i18n.getFixedT("de")), de);
  }
});

test("keeps quotes and line breaks inside titles", () => {
  const t = i18n.getFixedT("en");
  const linked = (opportunityTitle) => entry({ kind: "linked", opportunityTitle, imported: false });
  assert.equal(formatActivityDetail(linked('Café "Am Park"'), t), 'Linked to "Café "Am Park""');
  assert.equal(formatActivityDetail(linked("Foo\nBar"), t), 'Linked to "Foo\nBar"');
});

test("falls back to #<id> without a title or with an empty one", () => {
  const t = i18n.getFixedT("en");
  const match = { kind: "removed", opportunityId: 13, from: Status.PAST };
  assert.equal(formatActivityDetail({ detail: DETAIL, match }, t), 'Removed from "#13" (was Past)');
  assert.equal(
    formatActivityDetail({ detail: DETAIL, match: { ...match, opportunityTitle: "" } }, t),
    'Removed from "#13" (was Past)',
  );
});

test("shows the raw detail without a match, an opportunity reference or a known kind", () => {
  const t = i18n.getFixedT("en");
  assert.equal(formatActivityDetail(entry({ kind: "replaced" }), t), DETAIL);
  assert.equal(formatActivityDetail({ detail: DETAIL }, t), DETAIL);
  assert.equal(formatActivityDetail({ detail: DETAIL, match: { kind: "removed", from: Status.PAST } }, t), DETAIL);
});

test("an unknown opp-* status keeps the sentence translated and shows the raw id", () => {
  assert.equal(
    formatActivityDetail(
      entry({ kind: "status-changed", from: Status.MATCHED, to: "opp-on-hold" }),
      i18n.getFixedT("de"),
    ),
    "„X“: Zugeordnet → opp-on-hold",
  );
});

test("every match key exists in en and de", () => {
  for (const lng of ["en", "de"]) {
    const keys = translations(lng).dashboard.volunteerActivityLog;
    for (const key of [
      "emptyState",
      "linked",
      "linkedAs",
      "removed",
      "statusChanged",
      "statusChangedFrom",
      "imported",
    ]) {
      assert.ok(keys[key], `${lng}: dashboard.volunteerActivityLog.${key}`);
    }
    for (const status of Object.values(Status)) {
      assert.ok(translations(lng).dashboard.volunteerProfile.opportunitiesSec.tabs[status], `${lng}: ${status}`);
    }
  }
});
