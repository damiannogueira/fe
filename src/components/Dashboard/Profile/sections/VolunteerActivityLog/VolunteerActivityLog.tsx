import { TFunction } from "i18next";
import { ApiVolunteerGet } from "need4deed-sdk";
import { useGetVolunteerActivityLog } from "@/hooks/useGetVolunteerActivityLog";
import { SectionEmptyState, SectionWrapper } from "../shared/styles";
import { useTranslation } from "react-i18next";
import { VolunteerActivityLogTableContainer } from "./styles";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@/components/core/common/Table";
import { formatDateTime } from "../shared/utils/formatDateTime";
import { formatActivityDetail } from "./format-activity-detail";

type ActivityLogTableProps<T extends { id: number; occurredAt: Date }> = {
  activities: T[];
  formatDetail: (activity: T, t: TFunction) => string;
};

export const ActivityLogTable = <T extends { id: number; occurredAt: Date }>({
  activities,
  formatDetail,
}: ActivityLogTableProps<T>) => {
  const { t } = useTranslation();

  return (
    <SectionWrapper>
      {activities.length === 0 ? (
        <SectionEmptyState>{t("dashboard.volunteerActivityLog.emptyState")}</SectionEmptyState>
      ) : (
        <VolunteerActivityLogTableContainer>
          <Table>
            <TableHeader>
              <TableHeaderCell>{t("dashboard.activityLog.activity")}</TableHeaderCell>
              <TableHeaderCell $width="185px">{t("dashboard.activityLog.dateAndTime")}</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {activities.map((activity, index) => (
                <TableRow key={activity.id} $isLast={index === activities.length - 1}>
                  <TableCell>{formatDetail(activity, t)}</TableCell>
                  <TableCell $width="185px" $noWrap>
                    {formatDateTime(activity.occurredAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VolunteerActivityLogTableContainer>
      )}
    </SectionWrapper>
  );
};

type VolunteerActivityLogProps = {
  volunteer: ApiVolunteerGet;
};

export const VolunteerActivityLog = ({ volunteer }: VolunteerActivityLogProps) => {
  const { activities } = useGetVolunteerActivityLog(volunteer.id);

  return <ActivityLogTable activities={activities} formatDetail={formatActivityDetail} />;
};
