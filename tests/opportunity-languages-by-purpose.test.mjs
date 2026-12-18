import assert from "node:assert/strict";
import test from "node:test";
import sdk from "need4deed-sdk";
import { loadModule } from "./helpers/load-module.mjs";

const { LangPurpose } = sdk;
const { EMPTY_PLACEHOLDER_VALUE } = loadModule("src/config/constants.ts");
const { formatLanguagesByPurpose } = loadModule(
  "src/components/Dashboard/Profile/sections/OpportunityDetails/formatters.ts",
);

const identityT = (key) => key;

test("filters by a single purpose and skips languages without a purpose", () => {
  const languages = [
    { id: 1, title: "German", purpose: LangPurpose.GENERAL },
    { id: 2, title: "Arabic", purpose: LangPurpose.RECIPIENT },
    { id: 3, title: "French" },
  ];

  assert.equal(formatLanguagesByPurpose(languages, LangPurpose.GENERAL, identityT), "German");
});

test("includes both RECIPIENT and TRANSLATION languages when passed a list of purposes", () => {
  const languages = [
    { id: 1, title: "German", purpose: LangPurpose.GENERAL },
    { id: 2, title: "Arabic", purpose: LangPurpose.RECIPIENT },
    { id: 3, title: "Farsi/Dari", purpose: LangPurpose.TRANSLATION },
  ];

  assert.equal(
    formatLanguagesByPurpose(languages, [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION], identityT),
    "Arabic, Farsi/Dari",
  );
  assert.equal(
    formatLanguagesByPurpose(
      languages,
      [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION, LangPurpose.GENERAL],
      identityT,
    ),
    "German, Arabic, Farsi/Dari",
  );
});

test("deduplicates languages by id across matching purposes", () => {
  const languages = [
    { id: 2, title: "Farsi", purpose: LangPurpose.RECIPIENT },
    { id: 2, title: "Farsi/Dari", purpose: LangPurpose.TRANSLATION },
    { id: 2, title: "Farsi", purpose: LangPurpose.GENERAL },
    { id: 4, title: "Ukrainian", purpose: LangPurpose.TRANSLATION },
  ];

  assert.equal(
    formatLanguagesByPurpose(languages, [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION], identityT),
    "Farsi, Ukrainian",
  );
});

test("returns EMPTY_PLACEHOLDER_VALUE when no languages match or the list is empty", () => {
  const languages = [{ id: 1, title: "German", purpose: LangPurpose.GENERAL }];

  assert.equal(
    formatLanguagesByPurpose(languages, [LangPurpose.RECIPIENT, LangPurpose.TRANSLATION], identityT, true),
    EMPTY_PLACEHOLDER_VALUE,
  );
  assert.equal(formatLanguagesByPurpose([], LangPurpose.GENERAL, identityT, true), EMPTY_PLACEHOLDER_VALUE);
});

test("translates matching languageNames keys and falls back to the raw title", () => {
  const translations = { "languageNames.german": "Deutsch", "languageNames.arabic": "Arabisch" };
  const t = (key) => translations[key] ?? key;
  const languages = [
    { id: 1, title: "German", purpose: LangPurpose.GENERAL },
    { id: 2, title: "Arabic", purpose: LangPurpose.TRANSLATION },
    { id: 3, title: "Farsi/Dari", purpose: LangPurpose.TRANSLATION },
  ];

  assert.equal(
    formatLanguagesByPurpose(languages, [LangPurpose.GENERAL, LangPurpose.TRANSLATION], t),
    "Deutsch, Arabisch, Farsi/Dari",
  );
});
