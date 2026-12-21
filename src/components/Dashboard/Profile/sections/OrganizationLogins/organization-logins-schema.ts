import { AgentRoleType } from "need4deed-sdk";
import { z } from "zod";

const i18nPrefix = "dashboard.organizationProfile.logins.errors";

export const createOrganizationLoginSchema = (t: (key: string) => string) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, t(`${i18nPrefix}.emailRequired`))
      .refine((value) => z.email().safeParse(value).success, {
        message: t(`${i18nPrefix}.emailInvalid`),
      }),
    role: z.enum(AgentRoleType, {
      error: t(`${i18nPrefix}.roleRequired`),
    }),
  });

export type OrganizationLoginFormData = z.infer<ReturnType<typeof createOrganizationLoginSchema>>;
