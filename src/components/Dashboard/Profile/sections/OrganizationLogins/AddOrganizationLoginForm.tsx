"use client";

import { Button } from "@/components/core/button";
import { FormInput } from "@/components/core/common";
import { ErrorMessage } from "@/components/core/common/ErrorMessage";
import { AGENT_ROLE_KEYS } from "@/config/constants";
import { zodResolver } from "@hookform/resolvers/zod";
import { AgentRoleType, ApiOrganizationMemberPost } from "need4deed-sdk";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useEnumTranslation } from "../ContactDetails/shared";
import { AddOrganizationMemberErrorReason } from "./helpers";
import { createOrganizationLoginSchema, OrganizationLoginFormData } from "./organization-logins-schema";
import { AddLoginForm, EmailInputWrapper, FieldGroup, FieldLabel, RoleSelect, SubmitButtonWrapper } from "./styles";

type Props = {
  isAdding: boolean;
  addErrorReason: AddOrganizationMemberErrorReason | null;
  onClearServerError: () => void;
  onSubmitMember: (payload: ApiOrganizationMemberPost, onSuccess: () => void) => void;
};

const EMPTY_VALUES: OrganizationLoginFormData = {
  email: "",
  role: "" as AgentRoleType,
};

export const AddOrganizationLoginForm = ({ isAdding, addErrorReason, onClearServerError, onSubmitMember }: Props) => {
  const { t } = useTranslation();
  const emailId = useId();
  const roleId = useId();
  const { toLabel } = useEnumTranslation(AGENT_ROLE_KEYS, "dashboard.agentProfile.contactDetails.roles");

  const emailServerError =
    addErrorReason === "noNgoLogin" ? t("dashboard.organizationProfile.logins.errors.noNgoLogin") : undefined;
  const roleServerError =
    addErrorReason === "alreadyMember" ? t("dashboard.organizationProfile.logins.errors.alreadyMember") : undefined;

  const schema = createOrganizationLoginSchema(t);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid, isSubmitted },
  } = useForm<OrganizationLoginFormData>({
    mode: "onChange",
    resolver: zodResolver(schema),
    defaultValues: EMPTY_VALUES,
  });

  const handleFormSubmit = (values: OrganizationLoginFormData) => {
    onClearServerError();
    onSubmitMember(
      {
        email: values.email.trim(),
        role: values.role,
      },
      () => reset(EMPTY_VALUES),
    );
  };

  return (
    <AddLoginForm onSubmit={handleSubmit(handleFormSubmit)} noValidate data-testid="organization-logins-add-form">
      <FieldGroup $grow>
        <FieldLabel htmlFor={emailId}>{t("dashboard.organizationProfile.logins.emailLabel")}</FieldLabel>
        <EmailInputWrapper>
          <Controller
            name="email"
            control={control}
            render={({ field, fieldState }) => {
              const validationError =
                (fieldState.isTouched || isSubmitted) && fieldState.error?.message
                  ? [fieldState.error.message]
                  : undefined;
              const errors = emailServerError ? [emailServerError] : validationError;

              return (
                <FormInput
                  id={emailId}
                  name={field.name}
                  type="email"
                  autoComplete="email"
                  disabled={isAdding}
                  placeHolder={t("dashboard.organizationProfile.logins.emailPlaceholder")}
                  value={field.value}
                  onBlur={field.onBlur}
                  onInputChange={(value) => {
                    if (addErrorReason) onClearServerError();
                    field.onChange(value);
                  }}
                  errors={errors}
                />
              );
            }}
          />
        </EmailInputWrapper>
      </FieldGroup>

      <FieldGroup>
        <FieldLabel htmlFor={roleId}>{t("dashboard.organizationProfile.logins.roleLabel")}</FieldLabel>
        <Controller
          name="role"
          control={control}
          render={({ field, fieldState }) => {
            const validationError =
              (fieldState.isTouched || isSubmitted) && fieldState.error?.message ? fieldState.error.message : undefined;
            const roleError = roleServerError ?? validationError;
            const roleErrorId = `${roleId}-error`;

            return (
              <>
                <RoleSelect
                  id={roleId}
                  name={field.name}
                  value={field.value}
                  disabled={isAdding}
                  onBlur={field.onBlur}
                  onChange={(event) => {
                    if (addErrorReason) onClearServerError();
                    field.onChange(event.target.value as AgentRoleType);
                  }}
                  aria-invalid={Boolean(roleError) || undefined}
                  aria-describedby={roleError ? roleErrorId : undefined}
                >
                  <option value="" disabled>
                    {t("dashboard.organizationProfile.logins.rolePlaceholder")}
                  </option>
                  {AGENT_ROLE_KEYS.map((role) => (
                    <option key={role} value={role}>
                      {toLabel(role)}
                    </option>
                  ))}
                </RoleSelect>
                {roleError ? <ErrorMessage id={roleErrorId} message={roleError} /> : null}
              </>
            );
          }}
        />
      </FieldGroup>

      <SubmitButtonWrapper>
        <Button
          type="submit"
          text={t("dashboard.organizationProfile.logins.add")}
          disabled={isAdding || !isValid}
          width="auto"
        />
      </SubmitButtonWrapper>
    </AddLoginForm>
  );
};
