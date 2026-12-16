"use client";

import { ConfirmationDialog } from "@/components/core/common/ConfirmationDialog";
import { useTranslation } from "react-i18next";

type Props = {
  displayName: string;
  roleLabel: string;
  isRemoving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export const RemoveOrganizationLoginDialog = ({ displayName, roleLabel, isRemoving, onCancel, onConfirm }: Props) => {
  const { t } = useTranslation();

  return (
    <ConfirmationDialog
      title={t("dashboard.organizationProfile.logins.removeConfirmTitle")}
      message={t("dashboard.organizationProfile.logins.removeConfirmMessage", {
        name: displayName,
        role: roleLabel,
      })}
      confirmText={t("dashboard.organizationProfile.logins.remove")}
      onCancel={onCancel}
      onConfirm={onConfirm}
      cancelDisabled={isRemoving}
      confirmDisabled={isRemoving}
    />
  );
};
