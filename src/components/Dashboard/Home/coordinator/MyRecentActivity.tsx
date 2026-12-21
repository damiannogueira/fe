import { Heading4 } from "@/components/styled/text";
import { ChatCircleIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { TFunction } from "i18next";
import Link from "next/link";
import { ApiMyActivityItem, MyActivityKind } from "need4deed-sdk";
import { useTranslation } from "react-i18next";
import { useGetMyActivity } from "@/hooks/useGetMyActivity";
import { formatDateTime } from "../../Profile/sections/shared/utils/formatDateTime";
import { formatActivityDetail } from "../../Profile/sections/VolunteerActivityLog/format-activity-detail";
import { processEntity } from "../helpers";
import { ActivityDate, ActivityText, EarlierActivity, EarlierActivityRows, TagContainer, TagRow } from "../styles";
import { splitByWeek } from "./split-by-week";

const LEADING_MENTION = /^<@\d+>\s*/;
const MENTION = /<@\d+>/g;

function activityText(item: ApiMyActivityItem, t: TFunction): string {
  if (item.kind === MyActivityKind.CHANGE && item.changeType) {
    return formatActivityDetail({ detail: item.text, match: item.match }, t);
  }
  return item.text.replace(LEADING_MENTION, "").replace(MENTION, "@");
}

function ActivityRow({ item }: { item: ApiMyActivityItem }) {
  const { t, i18n } = useTranslation();
  const Icon = item.kind === MyActivityKind.COMMENT ? ChatCircleIcon : PencilSimpleIcon;

  return (
    <TagRow $isRead>
      <Link
        href={{
          pathname: processEntity[item.entityType].linkUrl(i18n.language, item.entityId),
          query: item.kind === MyActivityKind.COMMENT ? { scrollTo: "coordinator-comments" } : undefined,
        }}
      >
        <Icon size={22} />
        <ActivityText>
          <Heading4>
            <strong>{item.entityTitle}</strong>: {activityText(item, t)}
          </Heading4>
        </ActivityText>
        <ActivityDate>{formatDateTime(new Date(item.occurredAt))}</ActivityDate>
      </Link>
    </TagRow>
  );
}

export function MyRecentActivity() {
  const { t } = useTranslation();
  const { activity, isLoading, isError } = useGetMyActivity();

  if (isLoading) {
    return <Heading4>{t("dashboard.home.content.loading")}</Heading4>;
  }
  if (isError) {
    return <Heading4>{t("dashboard.home.content.error")}</Heading4>;
  }
  if (activity.length === 0) {
    return <Heading4>{t("dashboard.home.content.noActivity")}</Heading4>;
  }

  const { thisWeek, earlier } = splitByWeek(activity, (item) => item.occurredAt);

  return (
    <TagContainer>
      {thisWeek.length === 0 && <Heading4>{t("dashboard.home.content.noActivityThisWeek")}</Heading4>}
      {thisWeek.map((item) => (
        <ActivityRow key={item.id} item={item} />
      ))}
      {earlier.length > 0 && (
        <EarlierActivity>
          <summary>{t("dashboard.home.content.earlierActivity", { count: earlier.length })}</summary>
          <EarlierActivityRows>
            {earlier.map((item) => (
              <ActivityRow key={item.id} item={item} />
            ))}
          </EarlierActivityRows>
        </EarlierActivity>
      )}
    </TagContainer>
  );
}
