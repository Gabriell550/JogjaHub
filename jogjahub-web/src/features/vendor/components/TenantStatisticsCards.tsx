"use client";

import { useMemo, useState } from "react";
import type { BookingResource } from "@/src/types/booking";
import {
  STAT_PERIODS,
  calcAverage,
  calcPercentChange,
  formatCountId,
  formatPercentChange,
  formatRupiahId,
  getBookingStats,
  type PeriodKey,
} from "@/src/features/vendor/bookingStats";
import { TenantStatChart, type ChartMode } from "@/src/features/vendor/components/TenantStatChart";

interface StatCardItemProps {
  title: string;
  subtitle: string;
  value: number;
  values: readonly number[];
  labels: readonly string[];
  change: number | null;
  periodLabel: string;
  formatValue: (value: number) => string;
  masked?: boolean;
  accentColor?: string;
  chartMode: ChartMode;
  onChangeChartMode: (mode: ChartMode) => void;
}

function DeltaPill({ change }: { change: number | null }) {
  if (change === null) {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E2BFB0] bg-[#FFF8F2] px-2.5 py-0.5 text-xs font-semibold text-[#5A4136]">
        Periode awal
      </span>
    );
  }
  const negative = change < -0.05;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${
        negative
          ? "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]"
          : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
      }`}
    >
      <span aria-hidden="true">{negative ? "↘" : "↗"}</span>
      <span>{formatPercentChange(change)}</span>
    </span>
  );
}

export function ChartModeToggle({
  mode,
  onChange,
}: {
  mode: ChartMode;
  onChange: (mode: ChartMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Mode tampilan grafik"
      className="inline-flex rounded-xl border border-[#E2BFB0] bg-[#FFF8F2] p-0.5"
    >
      <button
        type="button"
        aria-pressed={mode === "area"}
        aria-label="Grafik garis area"
        title="Grafik area"
        onClick={() => onChange("area")}
        className={`inline-flex h-8 w-9 items-center justify-center rounded-lg transition-colors ${
          mode === "area"
            ? "bg-white text-[#A04100] shadow-xs"
            : "text-[#5A4136] hover:text-[#121C2A]"
        }`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M17 7h4v4" />
        </svg>
      </button>
      <button
        type="button"
        aria-pressed={mode === "bar"}
        aria-label="Grafik batang"
        title="Grafik batang"
        onClick={() => onChange("bar")}
        className={`inline-flex h-8 w-9 items-center justify-center rounded-lg transition-colors ${
          mode === "bar"
            ? "bg-white text-[#A04100] shadow-xs"
            : "text-[#5A4136] hover:text-[#121C2A]"
        }`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 20V10M12 20V4M18 20v-7" />
        </svg>
      </button>
    </div>
  );
}

function SingleStatCard({
  title,
  subtitle,
  value,
  values,
  labels,
  change,
  periodLabel,
  formatValue,
  masked = false,
  accentColor = "#A04100",
  chartMode,
  onChangeChartMode,
}: StatCardItemProps) {
  return (
    <article className="rounded-2xl border border-[#E2BFB0]/85 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5A4136]">
            {title}
          </p>
          <p className="font-display mt-1.5 text-3xl font-extrabold tracking-tight tabular-nums text-[#121C2A]">
            {masked ? "Rp ••••••" : formatValue(value)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DeltaPill change={change} />
          <ChartModeToggle mode={chartMode} onChange={onChangeChartMode} />
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#5A4136]">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF0E5] px-2.5 py-1 font-semibold text-[#7B3200]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>{periodLabel}</span>
        </span>
        <span>{subtitle}</span>
      </div>

      <div className="mt-5">
        <TenantStatChart
          labels={labels}
          values={values}
          formatValue={formatValue}
          mode={chartMode}
          accentColor={accentColor}
          masked={masked}
          ariaLabel={`Grafik ${title} periode ${periodLabel}`}
        />
      </div>
    </article>
  );
}

export function PeriodSelector({
  period,
  onChange,
}: {
  period: PeriodKey;
  onChange: (period: PeriodKey) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Pilih periode statistik"
      className="inline-flex flex-wrap gap-1 rounded-full border border-[#E2BFB0] bg-[#FFF8F2] p-1"
    >
      {STAT_PERIODS.map((item) => {
        const selected = item.key === period;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.key)}
            className={`min-h-9 rounded-full px-4 text-xs font-bold transition-colors ${
              selected
                ? "bg-[#A04100] text-white shadow-xs"
                : "text-[#5A4136] hover:bg-[#FFF0E5] hover:text-[#121C2A]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function TenantStatisticsCards({
  records,
  initialPeriod = "week",
  hideBalance = false,
}: {
  records: readonly BookingResource[];
  initialPeriod?: PeriodKey;
  hideBalance?: boolean;
}) {
  const [period, setPeriod] = useState<PeriodKey>(initialPeriod);
  const [chartMode, setChartMode] = useState<ChartMode>("area");

  const stats = useMemo(() => getBookingStats(records, period), [records, period]);
  const totalRevenue = useMemo(
    () => stats.revenue.reduce((sum, val) => sum + val, 0),
    [stats.revenue],
  );
  const totalOrders = useMemo(
    () => stats.orders.reduce((sum, val) => sum + val, 0),
    [stats.orders],
  );
  const averagePayment = calcAverage(totalRevenue, stats.paidCount);
  const previousAverage = calcAverage(stats.previousRevenue, stats.previousPaidCount);
  const avgSeries = useMemo(
    () => stats.revenue.map((val, idx) => calcAverage(val, stats.paidCounts[idx])),
    [stats.paidCounts, stats.revenue],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#5A4136]">
            Rentang aktif (WIB): <strong className="text-[#121C2A]">{stats.periodLabel}</strong>
          </p>
        </div>
        <PeriodSelector period={period} onChange={setPeriod} />
      </div>

      {/* 3 Mobile-parity stat cards */}
      <div className="grid gap-5">
        <SingleStatCard
          title="Total Pendapatan"
          subtitle="Dihitung dari pembayaran berstatus lunas (WIB)"
          value={totalRevenue}
          values={stats.revenue}
          labels={stats.labels}
          change={calcPercentChange(totalRevenue, stats.previousRevenue)}
          periodLabel={stats.periodLabel}
          formatValue={formatRupiahId}
          masked={hideBalance}
          accentColor="#A04100"
          chartMode={chartMode}
          onChangeChartMode={setChartMode}
        />

        <div className="grid gap-5 xl:grid-cols-2">
          <SingleStatCard
            title="Total Pesanan"
            subtitle="Semua pesanan masuk pada periode terpilih"
            value={totalOrders}
            values={stats.orders}
            labels={stats.labels}
            change={calcPercentChange(totalOrders, stats.previousOrders)}
            periodLabel={stats.periodLabel}
            formatValue={formatCountId}
            accentColor="#121C2A"
            chartMode={chartMode}
            onChangeChartMode={setChartMode}
          />

          <SingleStatCard
            title="Rata-rata per Pembayaran"
            subtitle={`${formatCountId(stats.paidCount)} transaksi dibayar`}
            value={averagePayment}
            values={avgSeries}
            labels={stats.labels}
            change={calcPercentChange(averagePayment, previousAverage)}
            periodLabel={stats.periodLabel}
            formatValue={formatRupiahId}
            masked={hideBalance}
            accentColor="#7B3200"
            chartMode={chartMode}
            onChangeChartMode={setChartMode}
          />
        </div>
      </div>

      {/* Period breakdown table (web bonus for deeper insight) */}
      <div className="overflow-hidden rounded-2xl border border-[#E2BFB0]/85 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2BFB0]/70 px-5 py-4">
          <h2 className="font-display text-base font-bold text-[#121C2A]">
            Rincian per Rentang Waktu
          </h2>
          <span className="text-xs font-medium text-[#5A4136]">Zona waktu WIB (Asia/Jakarta)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2BFB0]/70 bg-[#FFF8F2] text-xs font-bold uppercase tracking-[0.06em] text-[#5A4136]">
                <th className="px-5 py-3">Rentang</th>
                <th className="px-5 py-3 text-right">Pesanan</th>
                <th className="px-5 py-3 text-right">Lunas</th>
                <th className="px-5 py-3 text-right">Pendapatan</th>
                <th className="px-5 py-3 text-right">Rata-rata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2BFB0]/50">
              {stats.labels.map((label, index) => (
                <tr key={label} className="hover:bg-[#FFF8F2]/60">
                  <td className="px-5 py-3 font-semibold text-[#121C2A]">{label}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-[#121C2A]">
                    {formatCountId(stats.orders[index])}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-[#5A4136]">
                    {formatCountId(stats.paidCounts[index])}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-[#121C2A]">
                    {hideBalance ? "Rp ••••••" : formatRupiahId(stats.revenue[index])}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-[#5A4136]">
                    {hideBalance ? "Rp ••••••" : formatRupiahId(avgSeries[index])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
