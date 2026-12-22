import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createFormControl } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loadModule } from "./helpers/load-module.mjs";

const forms = "src/components/forms/";
const css = "./index.module.css";
const classes = new Proxy({}, { get: (_, key) => key });

test("text input retains its value and describes a separate error below its label", () => {
  const { default: Field } = loadModule(forms + "SimpleInputField.tsx", {
    react: { useId: () => "error-id" },
    "react-hook-form": { Controller: "controller" },
    [css]: classes,
  });
  const tree = Field({ control: {}, name: "postcode", label: "PLZ" }).props.render({
    field: { value: "109" },
    fieldState: { invalid: true, error: { message: "Invalid postcode" } },
  });
  const [, label, error] = tree.props.children;
  const [, input] = label.props.children;
  assert.equal(label.props.children.length, 2);
  assert.equal(input.props.value, "109");
  assert.equal(input.props["aria-invalid"], true);
  assert.equal(input.props["aria-describedby"], error.props.id);
  assert.equal(error.props.error, "Invalid postcode");
});

test("localized phone and comments captions stay associated with their populated inputs", () => {
  const { default: Field } = loadModule(forms + "SimpleInputField.tsx", {
    react: { useId: () => "error-id" },
    "react-hook-form": { Controller: "controller" },
    [css]: classes,
  });
  for (const lang of ["de", "en"]) {
    const catalog = JSON.parse(readFileSync(new URL(`../public/locales/${lang}/translations.json`, import.meta.url)));
    for (const [name, value] of [
      ["phone", "123"],
      ["comments", "Available on Fridays"],
    ]) {
      const label = catalog.form.becomeVolunteer.fields[name].label;
      const tree = Field({ control: {}, name, label }).props.render({
        field: { value },
        fieldState: { invalid: false },
      });
      const [, fieldLabel, error] = tree.props.children;
      const [caption, input] = fieldLabel.props.children;
      assert.equal(caption.props.children, label);
      assert.equal(fieldLabel.props.htmlFor, input.props.id);
      assert.equal(input.props.value, value);
      assert.equal(input.props["aria-invalid"], undefined);
      assert.equal(input.props["aria-describedby"], undefined);
      assert.equal(error, undefined);
    }
  }
});

test("public form validates after blur or submit and clears a corrected postcode", async () => {
  const source = readFileSync(forms + "BecomeVolunteer/BecomeVolunteer.tsx", "utf8");
  const mode = source.match(/\bmode: "([^"]+)"/)?.[1];
  const { createBecomeVolunteerSchema } = loadModule(forms + "BecomeVolunteer/becomeVolunteerSchema.ts", {
    "@/utils": {},
  });
  const form = createFormControl({
    mode,
    resolver: zodResolver(createBecomeVolunteerSchema((key) => key)),
    defaultValues: { postcode: "", locations: [], availability: [], languages: [], activities: [], name: "" },
  });
  const field = form.register("postcode");
  await field.onChange({ type: "change", target: { name: "postcode", value: "109" } });
  assert.equal(form.getFieldState("postcode").error, undefined);
  await field.onBlur({ type: "blur", target: { name: "postcode", value: "109" } });
  assert.equal(form.getFieldState("postcode").error?.message, "form.error.postcodeGermany");
  await field.onChange({ type: "change", target: { name: "postcode", value: "10999" } });
  assert.equal(form.getFieldState("postcode").error, undefined);
  await form.handleSubmit(
    () => assert.fail("Invalid submission reached the submit callback"),
    (errors) => assert.equal(errors.name?.message, "form.error.required"),
  )();
});

for (const [lang, labels] of Object.entries({ en: ["Language", "Level"], de: ["Sprache", "Niveau"] })) {
  test(`${lang}: each language row labels its selects and updates the correct row`, () => {
    const catalog = JSON.parse(readFileSync(new URL(`../public/locales/${lang}/translations.json`, import.meta.url)));
    const { LanguageFieldRow } = loadModule(forms + "LanguageFields/LanguageFieldRow.tsx", {
      "react-i18next": { useTranslation: () => ({ i18n: { language: lang } }) },
      "@/components/core/button": { Button: "button" },
      "@/hooks/useLists": { default: () => [] },
      "@/types": { LanguageLevel: { NATIVE: "native", FLUENT: "fluent", INTERMEDIATE: "intermediate" } },
      "../index.module.css": classes,
    });
    for (const id of [1, 2]) {
      const updates = [];
      const props = {
        language: { id, language: "1", level: "native" },
        disabledLanguages: [],
        onUpdateLanguage: (...args) => updates.push(args),
        onUpdateLevel: (...args) => updates.push(args),
        t: (key) => key.split(".").reduce((value, part) => value[part], catalog),
      };
      const row = LanguageFieldRow(props);
      row.props.children.slice(0, 2).forEach((label, index) => {
        assert.equal(label.type, "label");
        const [caption, select] = label.props.children;
        assert.equal(caption.props.children, labels[index]);
        assert.equal(select.type, "select");
        assert.equal(select.props.name, `${index ? "level" : "language"}-${id}`);
        assert.equal(select.props.value, index ? "native" : "1");
        select.props.onChange({ target: { value: index ? "fluent" : "2" } });
      });
      assert.deepEqual(updates, [
        [id, "2"],
        [id, "fluent"],
      ]);
      const languageOnlyRow = LanguageFieldRow({ ...props, showLevel: false });
      assert.equal(languageOnlyRow.props.children[0].props.children[1].props.value, "1");
      assert.equal(languageOnlyRow.props.children[1], false);
    }
  });
}
