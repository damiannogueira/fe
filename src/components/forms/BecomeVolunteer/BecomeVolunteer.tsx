"use client";
import { ROUTES } from "@/constants/routes";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lang } from "need4deed-sdk";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, RefCallBack, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { apiPathVolunteer } from "../../../config/constants";
import { getImageUrl } from "../../../utils/index";
import UploadIcon from "../../svg/Upload";

import { PLZChip } from "@/components/core/common";
import WithParentRef from "@/components/withParentRef";
import { useCheckPLZ } from "@/hooks/use-check-plz";
import usePostRequest from "@/hooks/usePostRequest";
import { LanguageLevel } from "@/types";
import ErrorAnnouncement from "../AddOpportunity/ErrorAnnouncement";
import { AvailabilityGrid } from "../AvailabilityGrid";
import FieldInfo from "../FieldInfo";
import HeaderWithHelp from "../HeaderWithHelp";
import style from "../index.module.css";
import { LanguageFields } from "../LanguageFields";
import MultipleCheckBoxInputsWithMore from "../MultipleCheckBoxInputsWithMore";
import MultipleRadioInputsWithMore from "../MultipleRadioInputsWithMore";
import SimpleInputField from "../SimpleInputField";
import { fallbackLists } from "../fallbackLists";
import { ListsOfOptions, OpportunityInfo } from "../types";
import { getAllSelectedFalse, getScheduleState, getTickMark, parseFormStateDTOVolunteer, VolunteerDTO } from "../utils";
import { createBecomeVolunteerSchema } from "./becomeVolunteerSchema";
import { VolunteerData } from "./dataStructure";

const thankYou = "form.becomeVolunteer.thankYou";
const somethingWrong = "form.becomeVolunteer.somethingWrong";

const focusFirstControl = (ref: RefCallBack) => (element: HTMLElement | null) =>
  ref(element ? { focus: () => element.querySelector<HTMLElement>("input, select, textarea")?.focus() } : null);

export default function BecomeVolunteer() {
  const [showErrorAnnouncement, setShowErrorAnnouncement] = useState(false);
  const navigate = useRouter();
  const { t, i18n } = useTranslation();
  const opportunityParams = useSearchParams();
  const language = i18n.language as Lang;

  const { postRequest } = usePostRequest<VolunteerDTO, Record<string, string | string[]>>({
    url: `${apiPathVolunteer}/legacy`,
  });

  const opportunity: OpportunityInfo = {
    id: opportunityParams.get("id") || "",
    title: opportunityParams.get("title") || "",
  };

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<VolunteerData>({
    resolver: zodResolver(createBecomeVolunteerSchema(t)),
    mode: "onTouched",
    defaultValues: {
      opportunityId: opportunity.id,
      name: "",
      email: "",
      phone: "",
      postcode: "",
      locations: getAllSelectedFalse(fallbackLists[ListsOfOptions.LOCATIONS]),
      availability: getScheduleState(),
      languages: [{ id: 1, language: "", level: LanguageLevel.NATIVE }],
      activities: getAllSelectedFalse([
        ...fallbackLists[ListsOfOptions.ACTIVITIES],
        ...fallbackLists[ListsOfOptions.ACTIVITIES_ACCOMPANYING],
      ]),
      skills: getAllSelectedFalse(fallbackLists[ListsOfOptions.SKILLS]),
      certOfGoodConduct: undefined,
      certMeaslesVaccination: undefined,
      leadFrom: getAllSelectedFalse(fallbackLists[ListsOfOptions.LEADS]),
      comments: "",
      consent: undefined,
      language,
    },
  });

  const onSubmit = async (value: VolunteerData) => {
    const { success } = await postRequest(parseFormStateDTOVolunteer({ ...value, language: i18n.language as Lang }));
    if (success) {
      navigate.push(`${ROUTES.announcement(i18n.language)}?pointer=${thankYou}`);
    } else {
      setShowErrorAnnouncement(true);
    }
  };

  const postcode = useWatch({ control, name: "postcode" });
  const plz = useCheckPLZ(postcode ?? "");
  const errorMessages = Array.from(
    new Set(
      Object.values(errors)
        .map((error) => error?.message)
        .filter(Boolean),
    ),
  ).join(", ");

  if (showErrorAnnouncement) {
    return <ErrorAnnouncement copies={somethingWrong} />;
  }

  return (
    <div className={`n4d-container ${style["form-container"]}`}>
      <div className={style["form-container-header"]}>
        <h1>
          {t("form.becomeVolunteer.header").toLocaleUpperCase()}
          <Image src={getImageUrl("N4D-logo-purple-on-transparent-h.webp")} alt="" width={180} height={100} />
        </h1>
        {opportunity.title ? (
          <h6>
            {t("form.becomeVolunteer.thanks")}: <i>{opportunity.title}</i>
          </h6>
        ) : null}
      </div>
      <form
        className={style["form-form-container"]}
        onSubmit={(e) => {
          e.stopPropagation();
          if (plz.status === "unknown" || plz.blocksSubmit) {
            e.preventDefault();
            if (plz.status === "unknown") document.getElementById("postcode")?.focus();
            return;
          }
          handleSubmit(onSubmit)(e);
        }}
      >
        <SimpleInputField control={control} name="name" label={t("form.becomeVolunteer.fields.name.label")} />
        <SimpleInputField control={control} name="email" label={t("form.becomeVolunteer.fields.email.label")} />
        <SimpleInputField control={control} name="phone" label={t("form.becomeVolunteer.fields.phone.label")} />
        <SimpleInputField control={control} name="postcode" label={t("form.becomeVolunteer.fields.postcode.label")} />
        <PLZChip status={plz.status} />
        <Controller
          control={control}
          name="locations"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <HeaderWithHelp
                textHelp={t("form.becomeVolunteer.fields.locations.helpText")}
                titleHelp={t("form.becomeVolunteer.fields.locations.helpTitle")}
                classNamePopup="form-help"
              >
                {t("form.becomeVolunteer.fields.locations.header")}
              </HeaderWithHelp>
              <h6>{t("form.becomeVolunteer.fields.locations.para")}</h6>
              <WithParentRef className={`${style["form-chip-list"]} ${style["form-pick"]}`}>
                <MultipleCheckBoxInputsWithMore name={field.name} value={field.value} onChange={field.onChange} />
                <FieldInfo error={fieldState.error?.message} />
              </WithParentRef>
            </fieldset>
          )}
        />
        <hr />
        <Controller
          control={control}
          name="languages"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <div className={`${style["form-table-wrapper"]} ${style["form-language-section"]}`}>
                <h3>{t("form.becomeVolunteer.fields.languages.headerWithoutAsterick")}</h3>
                <LanguageFields languages={field.value} onChange={field.onChange} t={t} />
              </div>
              <FieldInfo error={fieldState.error?.message} />
            </fieldset>
          )}
        />
        <Controller
          control={control}
          name="availability"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <AvailabilityGrid
                availability={field.value}
                onChange={field.onChange}
                header={t("form.becomeVolunteer.fields.availability.header")}
                t={t}
                currentLanguage={i18n.language as Lang}
              />
              <FieldInfo error={fieldState.error?.message} />
            </fieldset>
          )}
        />
        <hr />
        <Controller
          control={control}
          name="activities"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <HeaderWithHelp
                textHelp={t("form.becomeVolunteer.fields.activities.helpText")}
                titleHelp={t("form.becomeVolunteer.fields.activities.helpTitle")}
                classNamePopup="form-help"
              >
                {t("form.becomeVolunteer.fields.activities.header")}
              </HeaderWithHelp>
              <WithParentRef className={`${style["form-chip-list"]} ${style["form-pick"]}`}>
                <MultipleCheckBoxInputsWithMore name={field.name} value={field.value} onChange={field.onChange} />
                <FieldInfo error={fieldState.error?.message} />
              </WithParentRef>
            </fieldset>
          )}
        />
        <Controller
          control={control}
          name="skills"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <HeaderWithHelp
                textHelp={t("form.becomeVolunteer.fields.skills.helpText")}
                titleHelp={t("form.becomeVolunteer.fields.skills.helpTitle")}
                classNamePopup="form-help"
              >
                {t("form.becomeVolunteer.fields.skills.header")}
              </HeaderWithHelp>
              <WithParentRef className={`${style["form-chip-list"]} ${style["form-pick"]}`}>
                <MultipleCheckBoxInputsWithMore name={field.name} value={field.value} onChange={field.onChange} />
                <FieldInfo error={fieldState.error?.message} />
              </WithParentRef>
            </fieldset>
          )}
        />
        <Controller
          control={control}
          name="certOfGoodConduct"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <div className={style["form-pick"]}>
                <HeaderWithHelp
                  textHelp={t("form.becomeVolunteer.fields.certOfGoodConduct.helpText")}
                  titleHelp={t("form.becomeVolunteer.fields.certOfGoodConduct.helpTitle")}
                  classNamePopup="form-help"
                >
                  {t("form.becomeVolunteer.fields.certOfGoodConduct.header")}
                </HeaderWithHelp>
                <div className={style["form-chip-list"]}>
                  <MultipleRadioInputsWithMore
                    name={field.name}
                    items={[true, false]}
                    value={field.value}
                    onChange={field.onChange}
                    copyPath="form.becomeVolunteer.fields.certOfGoodConduct."
                  />
                </div>
                <FieldInfo error={fieldState.error?.message} />
              </div>
              <h6>
                <a href="https://www.berlin.de/laf/engagement/fuehrungszeugnis/" target="_blanc">
                  {t("form.becomeVolunteer.fields.certOfGoodConduct.why")}
                </a>
              </h6>
            </fieldset>
          )}
        />
        <Controller
          control={control}
          name="certMeaslesVaccination"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)} className={style["form-pick"]}>
              <HeaderWithHelp
                textHelp={t("form.becomeVolunteer.fields.certMeaslesVaccination.helpText")}
                titleHelp={t("form.becomeVolunteer.fields.certMeaslesVaccination.helpTitle")}
                classNamePopup="form-help"
              >
                {t("form.becomeVolunteer.fields.certMeaslesVaccination.header")}
              </HeaderWithHelp>
              <div className={style["form-chip-list"]}>
                <MultipleRadioInputsWithMore
                  name={field.name}
                  items={[true, false]}
                  value={field.value}
                  onChange={field.onChange}
                  copyPath="form.becomeVolunteer.fields.certMeaslesVaccination."
                />
              </div>
              <FieldInfo error={fieldState.error?.message} />
            </fieldset>
          )}
        />
        <Controller
          control={control}
          name="leadFrom"
          render={({ field, fieldState }) => (
            <fieldset ref={focusFirstControl(field.ref)}>
              <HeaderWithHelp
                textHelp={t("form.becomeVolunteer.fields.leadFrom.helpText")}
                titleHelp={t("form.becomeVolunteer.fields.leadFrom.helpTitle")}
                classNamePopup="form-help"
              >
                {t("form.becomeVolunteer.fields.leadFrom.header")}
              </HeaderWithHelp>
              <WithParentRef className={`${style["form-chip-list"]} ${style["form-pick"]}`}>
                <MultipleCheckBoxInputsWithMore name={field.name} value={field.value} onChange={field.onChange} />
                <FieldInfo error={fieldState.error?.message} />
              </WithParentRef>
            </fieldset>
          )}
        />
        <SimpleInputField control={control} name="comments" label={t("form.becomeVolunteer.fields.comments.label")} />
        <Controller
          control={control}
          name="consent"
          render={({ field, fieldState }) => (
            <div>
              <div className={`${style["form-chip-list"]} ${style["form-pick"]}`}>
                <input
                  ref={field.ref}
                  id="consent"
                  type="checkbox"
                  name="consent"
                  checked={!!field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
                <label htmlFor="consent">{getTickMark(!!field.value)}</label>
                <span>
                  {t("form.becomeVolunteer.fields.consent.header")}{" "}
                  <a href={ROUTES.privacy(i18n.language)}>{t("form.consent.dataPrivacy")}</a>{" "}
                  {t("form.becomeVolunteer.fields.consent.and")}{" "}
                  <a href={ROUTES.agreement(i18n.language)}>{t("website.footer.agreement")}</a>
                </span>
              </div>
              <FieldInfo error={fieldState.error?.message} />
            </div>
          )}
        />
        <div className={style["form-submit"]}>
          <button
            className="n4d-cta"
            type="submit"
            disabled={isSubmitting || isSubmitSuccessful || (plz.blocksSubmit && plz.status !== "unknown")}
          >
            {isSubmitting ? (
              "..."
            ) : (
              <>
                <UploadIcon />
                {t("form.button.submit").toUpperCase()}
              </>
            )}
          </button>
          {errorMessages ? (
            <em>
              {t("form.error.labelErrors")}: {errorMessages}
            </em>
          ) : null}
        </div>
      </form>
    </div>
  );
}
