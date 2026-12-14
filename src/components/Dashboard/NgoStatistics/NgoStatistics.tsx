"use client";

import { DatePickerWithLabel } from "@/components/core/common/DatePicker";
import { DashboardListLoading } from "@/components/Dashboard/common/DashboardListLoading";
import { formatHours } from "@/components/Dashboard/Profile/sections/ActivityLog/utils";
import { PageContainer } from "@/components/Dashboard/Profile/styles";
import { DashboardLayout } from "@/components/Layout";
import { Button } from "@/components/core/button";
import { Heading2, Heading4, Paragraph } from "@/components/styled/text";
import { apiPathAgent } from "@/config/constants";
import { useAgentStatistics } from "@/hooks/use-agent-statistics";
import { useCsvExport } from "@/hooks/useCsvExport";
import { useGetCurrentAgent } from "@/hooks/useGetCurrentAgent";
import { sortAgentOptions } from "@/utils/agent-options";
import { startOfMonth } from "date-fns";
import { de, enUS } from "date-fns/locale";
import { ApiAgentStatisticsCounts, ApiAgentStatisticsQuery, Lang, UserRole } from "need4deed-sdk";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CsvExportButton } from "../common/CsvExportButton";
import { ProjectPicker, useProjectParam } from "../common/ProjectPicker/ProjectPicker";
import { StatisticsChart } from "../Home/Statistics/StatisticsChart";
import { STATISTICS_MIN_YEAR } from "../Home/Statistics/metrics";
import {
  Card,
  CardHeader,
  Container,
  DataTable,
  DateRange,
  Field,
  FieldLabel,
  FiltersRow,
  Note,
  Select,
  TableScroll,
} from "../Home/Statistics/styles";
import {
  buildMonthlyChart,
  MONTHLY_NUMBERS,
  MonthlyNumber,
  OPPORTUNITY_STATUS_ORDER,
  statisticsTarget,
  toAgentStatisticsRange,
} from "./helpers";
import { StatusList, Tile, TileGrid, TileLabel, TileValue } from "./styles";

const KEY = "dashboard.ngoStatistics";

export function NgoStatistics() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const locale = lang === Lang.DE ? de : enUS;
  const {
    agentIds,
    readableAgentIds,
    currentAgents,
    traegerId,
    userRole,
    isLoading: isAgentLoading,
  } = useGetCurrentAgent();
  const { projectId, isTraegerUser } = useProjectParam();
  const [pickedNgo, setPickedNgo] = useState<number>();
  const canPickNgo = !isTraegerUser && agentIds.length > 1;
  const isAgent = userRole === UserRole.AGENT;

  const [from, setFrom] = useState<Date>();
  const [to, setTo] = useState<Date>();
  const [number, setNumber] = useState<MonthlyNumber>(MONTHLY_NUMBERS[0]);
  const [showTable, setShowTable] = useState(false);
  const isRangeValid = !from || !to || startOfMonth(from) <= startOfMonth(to);

  const statisticsAgentIds = agentIds.length > 0 ? agentIds : readableAgentIds;
  const { agentId, scope } = statisticsTarget(projectId ?? (canPickNgo ? pickedNgo : undefined), statisticsAgentIds);
  const exportName = !projectId && traegerId ? `traeger-${traegerId}` : `agent-${agentId}`;
  const query: ApiAgentStatisticsQuery = { ...scope, ...toAgentStatisticsRange(from, to) };
  const { statistics, isLoading, isError, isRefetching } = useAgentStatistics(agentId, query, isRangeValid);
  const { mutate: exportCsv, isPending: isExporting } = useCsvExport<ApiAgentStatisticsQuery>();

  const numberLabel = (key: MonthlyNumber) => t(`${KEY}.numbers.${key}`);
  const formatNumber = (key: MonthlyNumber, value: number) =>
    key === "hoursLogged" ? formatHours(value, lang) : String(value);
  const chart = useMemo(
    () => (statistics ? buildMonthlyChart(statistics, number, lang, t(`${KEY}.numbers.${number}`)) : undefined),
    [statistics, number, lang, t],
  );

  const handleExport = () => {
    if (agentId === undefined) return;
    exportCsv({
      apiPath: `${apiPathAgent}/${agentId}/statistics/export`,
      filename: `statistics-${exportName}.csv`,
      params: { ...query, language: lang },
    });
  };

  const totalsTiles = (totals: ApiAgentStatisticsCounts) =>
    MONTHLY_NUMBERS.map((key) => (
      <Tile key={key}>
        <TileValue>{formatNumber(key, totals[key])}</TileValue>
        <TileLabel>{numberLabel(key)}</TileLabel>
      </Tile>
    ));

  return (
    <DashboardLayout>
      <PageContainer>
        <Heading2>{t(`${KEY}.title`)}</Heading2>
        {!isAgentLoading && (!isAgent || statisticsAgentIds.length === 0) ? (
          <Paragraph color="var(--color-grey-500)">{t(`${KEY}.noNgo`)}</Paragraph>
        ) : (
          <Container>
            <ProjectPicker />
            {canPickNgo && (
              <Field>
                <FieldLabel htmlFor="ngo-statistics-ngo">{t(`${KEY}.ngo`)}</FieldLabel>
                <Select
                  id="ngo-statistics-ngo"
                  value={agentId ?? ""}
                  onChange={(event) => setPickedNgo(Number(event.target.value))}
                >
                  {sortAgentOptions(agentIds, currentAgents).map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.title}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <FiltersRow>
              <Field role="group" aria-labelledby="ngo-statistics-range">
                <FieldLabel as="span" id="ngo-statistics-range">
                  {t(`${KEY}.range`)}
                </FieldLabel>
                <DateRange>
                  <DatePickerWithLabel
                    date={from}
                    onSelect={setFrom}
                    locale={locale}
                    label={t(`${KEY}.from`)}
                    minYear={STATISTICS_MIN_YEAR}
                  />
                  <DatePickerWithLabel
                    date={to}
                    onSelect={setTo}
                    locale={locale}
                    label={t(`${KEY}.to`)}
                    minYear={STATISTICS_MIN_YEAR}
                  />
                  {(from || to) && (
                    <Button
                      text={t(`${KEY}.lastTwelveMonths`)}
                      onClick={() => {
                        setFrom(undefined);
                        setTo(undefined);
                      }}
                      backgroundcolor="transparent"
                      textColor="var(--color-aubergine)"
                      padding="0"
                    />
                  )}
                </DateRange>
              </Field>
              <CsvExportButton
                onClick={handleExport}
                disabled={isExporting || !isRangeValid || agentId === undefined}
              />
            </FiltersRow>

            {!isRangeValid ? (
              <Paragraph color="var(--color-red-600)" role="alert">
                {t(`${KEY}.invalidRange`)}
              </Paragraph>
            ) : isLoading || isAgentLoading ? (
              <DashboardListLoading />
            ) : isError || !statistics ? (
              <Paragraph color="var(--color-grey-500)">{t(`${KEY}.loadError`)}</Paragraph>
            ) : (
              <>
                <Card aria-labelledby="ngo-statistics-totals" aria-busy={isRefetching} $isDimmed={isRefetching}>
                  <Heading4 id="ngo-statistics-totals" margin={0}>
                    {t(`${KEY}.totals`)}
                  </Heading4>
                  <TileGrid>{totalsTiles(statistics.totals)}</TileGrid>
                  <Note>{t(`${KEY}.matchesNote`)}</Note>
                </Card>

                <Card aria-labelledby="ngo-statistics-current" aria-busy={isRefetching} $isDimmed={isRefetching}>
                  <Heading4 id="ngo-statistics-current" margin={0}>
                    {t(`${KEY}.current`)}
                  </Heading4>
                  <TileGrid>
                    <Tile>
                      <TileValue>{statistics.current.activeVolunteers}</TileValue>
                      <TileLabel>{t(`${KEY}.activeVolunteers`)}</TileLabel>
                    </Tile>
                    <Tile>
                      <TileValue>{statistics.current.ownVolunteers}</TileValue>
                      <TileLabel>{t(`${KEY}.ownVolunteers`)}</TileLabel>
                    </Tile>
                  </TileGrid>
                  <StatusList aria-label={t(`${KEY}.opportunitiesByStatus`)}>
                    {OPPORTUNITY_STATUS_ORDER.map((status) => (
                      <li key={status}>
                        <span>{t(`dashboard.opportunities.status.${status}`)}</span>
                        <strong>{statistics.current.opportunitiesByStatus[status]}</strong>
                      </li>
                    ))}
                  </StatusList>
                </Card>

                <Card aria-labelledby="ngo-statistics-chart" aria-busy={isRefetching} $isDimmed={isRefetching}>
                  <CardHeader>
                    <Heading4 id="ngo-statistics-chart" margin={0}>
                      {t(`${KEY}.perMonth`)}
                    </Heading4>
                    <Button
                      text={t(showTable ? `${KEY}.hideTable` : `${KEY}.showTable`)}
                      onClick={() => setShowTable((value) => !value)}
                      backgroundcolor="transparent"
                      textColor="var(--color-aubergine)"
                      padding="0"
                      aria-expanded={showTable}
                    />
                  </CardHeader>
                  <Field>
                    <FieldLabel htmlFor="ngo-statistics-number">{t(`${KEY}.number`)}</FieldLabel>
                    <Select
                      id="ngo-statistics-number"
                      value={number}
                      onChange={(event) => setNumber(event.target.value as MonthlyNumber)}
                    >
                      {MONTHLY_NUMBERS.map((key) => (
                        <option key={key} value={key}>
                          {numberLabel(key)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  {!chart || chart.isEmpty ? (
                    <Paragraph color="var(--color-grey-500)">{t(`${KEY}.empty`)}</Paragraph>
                  ) : (
                    <StatisticsChart
                      rows={chart.rows}
                      series={chart.series}
                      ariaLabel={numberLabel(number)}
                      formatValue={(value) => formatNumber(number, value)}
                    />
                  )}
                  {showTable && chart && (
                    <TableScroll>
                      <DataTable>
                        <caption className="visually-hidden">{t(`${KEY}.perMonth`)}</caption>
                        <thead>
                          <tr>
                            <th scope="col">{t(`${KEY}.month`)}</th>
                            {MONTHLY_NUMBERS.map((key) => (
                              <th key={key} scope="col">
                                {numberLabel(key)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {statistics.months.map((month, index) => (
                            <tr key={month.month}>
                              <th scope="row">{chart.rows[index]?.label ?? month.month}</th>
                              {MONTHLY_NUMBERS.map((key) => (
                                <td key={key}>{formatNumber(key, month[key])}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </DataTable>
                    </TableScroll>
                  )}
                </Card>
              </>
            )}
          </Container>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
