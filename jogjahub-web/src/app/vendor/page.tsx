"use client";

import { ServicePhotoImg } from "@/src/components/shared/ServicePhotoImg";
import { getServicePrimaryPhotoCandidates } from "@/src/lib/servicePhoto";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ROUTES } from "@/src/constants/routes";
import { usePortalProfile } from "@/src/features/vendor/portalProfile";
import { requestMessage } from "@/src/hooks/useApiRequest";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";
import {
  bookingCode,
  bookingStatusLabels,
  orderDate,
} from "@/src/features/booking/bookingDisplay";
import {
  STAT_PERIODS,
  calcAverage,
  calcPercentChange,
  formatCountId,
  formatPercentChange,
  formatRupiahId,
  getBookingStats,
  loadAllTenantBookings,
  loadAllTenantServices,
  loadTenantEarningsSummary,
  type EarningsSummary,
  type PeriodKey,
} from "@/src/features/vendor/bookingStats";
import {
  ChartModeToggle,
} from "@/src/features/vendor/components/TenantStatisticsCards";
import {
  TenantStatChart,
  type ChartMode,
} from "@/src/features/vendor/components/TenantStatChart";
import type { BookingResource, BookingStatus } from "@/src/types/booking";
import type { Service } from "@/src/types/service";

type HeroMetric = "revenue" | "orders" | "average";

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  confirmed: "border-[#BAE6FD] bg-[#F0F9FF] text-[#075985]",
  awaiting_completion_confirmation: "border-[#DDD6FE] bg-[#F5F3FF] text-[#5B21B6]",
  completed: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  cancelled: "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]",
};

export default function VendorDashboard() {
  const { profile, hideBalance, unreadChat } = usePortalProfile();

  const [bookings, setBookings] = useState<BookingResource[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [earnings, setEarnings] = useState<EarningsSummary | null>(null);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedTick, setLoadedTick] = useState(-1);

  const [period, setPeriod] = useState<PeriodKey>("week");
  const [metric, setMetric] = useState<HeroMetric>("revenue");
  const [chartMode, setChartMode] = useState<ChartMode>("area");

  const loading = loadedTick !== reloadTick;

  useEffect(() => {
    const controller = new AbortController();

    const bypassCache = reloadTick > 0;
    Promise.allSettled([
      loadAllTenantBookings(controller.signal, bypassCache),
      loadAllTenantServices(controller.signal, bypassCache),
      loadTenantEarningsSummary(controller.signal, bypassCache),
    ]).then(([bookRes, svcRes, earnRes]) => {
      if (controller.signal.aborted) return;

      if (bookRes.status === "fulfilled") {
        setBookings(bookRes.value);
      }
      if (svcRes.status === "fulfilled") {
        setServices(svcRes.value);
      }
      if (earnRes.status === "fulfilled") {
        setEarnings(earnRes.value);
      }

      if (bookRes.status === "rejected" && svcRes.status === "rejected") {
        setError(requestMessage(bookRes.reason));
      } else {
        setError("");
      }
      setLoadedTick(reloadTick);
    });

    return () => controller.abort();
  }, [reloadTick]);

  const stats = useMemo(() => getBookingStats(bookings, period), [bookings, period]);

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
  const averageSeries = useMemo(
    () => stats.revenue.map((val, idx) => calcAverage(val, stats.paidCounts[idx])),
    [stats.paidCounts, stats.revenue],
  );

  const heroChart = useMemo(() => {
    if (metric === "orders") {
      return {
        label: "Total Pesanan",
        value: totalOrders,
        formatted: formatCountId(totalOrders),
        values: stats.orders,
        change: calcPercentChange(totalOrders, stats.previousOrders),
        formatValue: formatCountId,
        masked: false,
      };
    }
    if (metric === "average") {
      return {
        label: "Rata-rata per Pembayaran",
        value: averagePayment,
        formatted: hideBalance ? "Rp ••••••" : formatRupiahId(averagePayment),
        values: averageSeries,
        change: calcPercentChange(averagePayment, previousAverage),
        formatValue: formatRupiahId,
        masked: hideBalance,
      };
    }
    return {
      label: "Total Pendapatan",
      value: totalRevenue,
      formatted: hideBalance ? "Rp ••••••" : formatRupiahId(totalRevenue),
      values: stats.revenue,
      change: calcPercentChange(totalRevenue, stats.previousRevenue),
      formatValue: formatRupiahId,
      masked: hideBalance,
    };
  }, [
    averagePayment,
    averageSeries,
    hideBalance,
    metric,
    previousAverage,
    stats.orders,
    stats.previousOrders,
    stats.previousRevenue,
    stats.revenue,
    totalOrders,
    totalRevenue,
  ]);

  const statusBreakdown = useMemo(() => {
    let pending = 0;
    let processing = 0;
    let completed = 0;
    let cancelled = 0;
    for (const item of bookings) {
      if (item.status === "pending") pending += 1;
      else if (item.status === "confirmed" || item.status === "awaiting_completion_confirmation") {
        processing += 1;
      } else if (item.status === "completed") completed += 1;
      else if (item.status === "cancelled") cancelled += 1;
    }
    const total = Math.max(bookings.length, 1);
    return {
      pending,
      processing,
      completed,
      cancelled,
      pendingPct: (pending / total) * 100,
      processingPct: (processing / total) * 100,
      completedPct: (completed / total) * 100,
    };
  }, [bookings]);

  const activeOrders = useMemo(
    () =>
      bookings
        .filter((item) => item.status !== "completed" && item.status !== "cancelled")
        .slice(0, 4),
    [bookings],
  );

  const activeServicesCount = useMemo(
    () => services.filter((item) => item.is_active !== false).length,
    [services],
  );

  const paidSharePct = totalOrders > 0 ? Math.min(100, Math.round((stats.paidCount / totalOrders) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Mercury-style Greeting & Action Pill Row */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.105em] text-[#A04100]">
              Dashboard Tenant · Mode Demo
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold tracking-[-0.03em] text-[#121C2A] sm:text-3xl">
              Selamat datang, {profile.business_name}
            </h1>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => setReloadTick((value) => value + 1)}
            className="inline-flex min-h-10 items-center rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-bold text-[#121C2A] transition-colors hover:bg-[#FFF0E5] disabled:opacity-55"
          >
            {loading ? "Memuat..." : "Segarkan data"}
          </button>
        </div>

        {/* Horizontal Quick Action Pills (Mercury action bar) */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={ROUTES.vendorServices}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#A04100] px-4 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-90"
          >
            <span aria-hidden="true">+</span>
            <span>Tambah Layanan</span>
          </Link>
          <Link
            href={ROUTES.vendorOrders}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-semibold text-[#121C2A] transition-colors hover:bg-[#FFF0E5]"
          >
            <span>Pesanan Masuk</span>
            {activeOrders.length > 0 ? (
              <span className="rounded-full bg-[#FFF0E5] px-1.5 py-0.5 text-[11px] font-bold text-[#A04100]">
                {activeOrders.length}
              </span>
            ) : null}
          </Link>
          <Link
            href={ROUTES.vendorCalendar}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-semibold text-[#121C2A] transition-colors hover:bg-[#FFF0E5]"
          >
            <span>Atur Jadwal</span>
          </Link>
          <Link
            href={ROUTES.vendorChat}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-semibold text-[#121C2A] transition-colors hover:bg-[#FFF0E5]"
          >
            <span>Buka Chat</span>
            {unreadChat > 0 ? (
              <span className="rounded-full bg-[#A04100] px-1.5 py-0.5 text-[11px] font-bold text-white">
                {unreadChat}
              </span>
            ) : null}
          </Link>
          <Link
            href={ROUTES.vendorStatistics}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-semibold text-[#121C2A] transition-colors hover:bg-[#FFF0E5]"
          >
            <span>Statistik Lengkap</span>
          </Link>
          <Link
            href={`${ROUTES.vendorProfile}#tujuan-pencairan`}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-semibold text-[#121C2A] transition-colors hover:bg-[#FFF0E5]"
          >
            <span>Tujuan Pencairan</span>
          </Link>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B91C1C]/35 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setReloadTick((value) => value + 1)}
            className="rounded-full border border-[#991B1B] px-3.5 py-1.5 text-xs font-bold"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {loading && bookings.length === 0 && services.length === 0 && !earnings ? (
        <div className="rounded-2xl border border-[#E2BFB0]/85 bg-white py-10 shadow-xs">
          <CapybaraLoader label="Memuat dashboard toko..." size="md" />
        </div>
      ) : (
      <>
      {/* Top Row: Main Mercury Chart Card + Right Summary Card */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.58fr)_minmax(0,1fr)]">
        {/* Left: Primary Balance & Live Statistics Chart */}
        <section
          aria-label="Grafik statistik utama"
          className="flex flex-col justify-between rounded-2xl border border-[#E2BFB0]/85 bg-white p-5 shadow-xs sm:p-6"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Pilih metrik grafik">
                {(
                  [
                    ["revenue", "Pendapatan"],
                    ["orders", "Pesanan"],
                    ["average", "Rata-rata"],
                  ] as const
                ).map(([key, label]) => {
                  const selected = metric === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setMetric(key)}
                      className={`min-h-8 rounded-full px-3 text-xs font-bold transition-colors ${
                        selected
                          ? "bg-[#FFF0E5] text-[#A04100]"
                          : "text-[#5A4136] hover:bg-[#FFF8F2] hover:text-[#121C2A]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <ChartModeToggle mode={chartMode} onChange={setChartMode} />
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
              <p className="font-display text-3xl font-extrabold tracking-tight tabular-nums text-[#121C2A] sm:text-4xl">
                {loading && bookings.length === 0 ? "Memuat..." : heroChart.formatted}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {heroChart.change !== null ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-bold tabular-nums ${
                      heroChart.change < -0.05
                        ? "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]"
                        : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                    }`}
                  >
                    <span aria-hidden="true">{heroChart.change < -0.05 ? "↘" : "↗"}</span>
                    <span>{formatPercentChange(heroChart.change)}</span>
                  </span>
                ) : (
                  <span className="rounded-full border border-[#E2BFB0] bg-[#FFF8F2] px-2.5 py-0.5 font-semibold text-[#5A4136]">
                    Periode awal
                  </span>
                )}
                <span className="text-[#5A4136]">vs periode sebelumnya</span>
              </div>
            </div>

            {/* Period selector + WIB range context */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2BFB0]/60 pb-4">
              <div className="inline-flex flex-wrap gap-1" role="tablist" aria-label="Pilih periode waktu">
                {STAT_PERIODS.map((item) => {
                  const selected = item.key === period;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setPeriod(item.key)}
                      className={`min-h-8 rounded-full px-3 text-xs font-bold transition-colors ${
                        selected
                          ? "bg-[#121C2A] text-[#FFF8F2]"
                          : "border border-[#E2BFB0] bg-[#FFF8F2] text-[#5A4136] hover:bg-[#FFF0E5] hover:text-[#121C2A]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-medium text-[#5A4136]">{stats.periodLabel}</span>
            </div>
          </div>

          <div className="mt-4">
            <TenantStatChart
              labels={stats.labels}
              values={heroChart.values}
              formatValue={heroChart.formatValue}
              mode={chartMode}
              masked={heroChart.masked}
              ariaLabel={`Grafik ${heroChart.label} periode ${stats.periodLabel}`}
            />
          </div>
        </section>

        {/* Right: Ringkasan Toko (Mercury "Accounts" list card) */}
        <section
          aria-label="Ringkasan toko dan dana"
          className="flex flex-col rounded-2xl border border-[#E2BFB0]/85 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#121C2A]">Ringkasan Toko</h2>
            <Link
              href={ROUTES.vendorEarnings}
              className="text-xs font-bold text-[#A04100] hover:underline"
            >
              Rincian dana ›
            </Link>
          </div>

          <ul className="mt-4 flex-1 divide-y divide-[#E2BFB0]/60">
            <li className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[#065F46]">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#121C2A]">Dana Sudah Dicairkan</p>
                  <p className="text-xs text-[#5A4136]">Simulasi pencairan demo</p>
                </div>
              </div>
              <p className="shrink-0 font-display text-sm font-bold tabular-nums text-[#121C2A]">
                {hideBalance
                  ? "Rp ••••••"
                  : earnings
                    ? formatRupiahId(earnings.disbursedTotal)
                    : loading
                      ? "..."
                      : "Rp0"}
              </p>
            </li>

            <li className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0E5] text-[#A04100]">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#121C2A]">Dana Tertahan / Proses</p>
                  <p className="text-xs text-[#5A4136]">Menunggu selesai atau tujuan</p>
                </div>
              </div>
              <p className="shrink-0 font-display text-sm font-bold tabular-nums text-[#121C2A]">
                {hideBalance
                  ? "Rp ••••••"
                  : earnings
                    ? formatRupiahId(earnings.heldTotal)
                    : loading
                      ? "..."
                      : "Rp0"}
              </p>
            </li>

            <li className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF8F2] border border-[#E2BFB0] text-[#7B3200]">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#121C2A]">Layanan Aktif</p>
                  <p className="text-xs text-[#5A4136]">Dari total {services.length} layanan</p>
                </div>
              </div>
              <Link
                href={ROUTES.vendorServices}
                className="shrink-0 font-display text-sm font-bold tabular-nums text-[#A04100] hover:underline"
              >
                {formatCountId(activeServicesCount)} ›
              </Link>
            </li>

            <li className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFBEB] text-[#92400E]">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <path d="M8 9h8M8 13h6" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#121C2A]">Pesanan Aktif</p>
                  <p className="text-xs text-[#5A4136]">Perlu dikonfirmasi / diselesaikan</p>
                </div>
              </div>
              <Link
                href={ROUTES.vendorOrders}
                className="shrink-0 font-display text-sm font-bold tabular-nums text-[#A04100] hover:underline"
              >
                {formatCountId(statusBreakdown.pending + statusBreakdown.processing)} ›
              </Link>
            </li>

            <li className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F0F9FF] text-[#075985]">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#121C2A]">Chat Belum Dibaca</p>
                  <p className="text-xs text-[#5A4136]">Pesan masuk pelanggan</p>
                </div>
              </div>
              <Link
                href={ROUTES.vendorChat}
                className="shrink-0 font-display text-sm font-bold tabular-nums text-[#A04100] hover:underline"
              >
                {formatCountId(unreadChat)} ›
              </Link>
            </li>
          </ul>

          {earnings && earnings.waitingDestinationCount > 0 ? (
            <Link
              href={`${ROUTES.vendorProfile}#tujuan-pencairan`}
              className="mt-3 rounded-xl border border-[#A04100]/40 bg-[#FFF0E5] px-3.5 py-2.5 text-xs font-semibold text-[#7B3200] hover:bg-[#FFE3CE]"
            >
              {earnings.waitingDestinationCount} pencairan menunggu tujuan rekening/e-wallet →
            </Link>
          ) : null}
        </section>
      </div>

      {/* Second Row: Order Pipeline Card + Mobile-Parity Statistics Summary Card */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Bottom-Left: Pesanan Perlu Tindakan (Mercury "Disputes" card rhythm) */}
        <section
          aria-label="Pesanan terbaru dan status pengerjaan"
          className="flex flex-col rounded-2xl border border-[#E2BFB0]/85 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#121C2A]">
                Pesanan Perlu Tindakan
              </h2>
              <p className="mt-0.5 text-xs text-[#5A4136]">
                {statusBreakdown.pending} menunggu · {statusBreakdown.processing} diproses · {statusBreakdown.completed} selesai
              </p>
            </div>
            <Link
              href={ROUTES.vendorOrders}
              className="text-xs font-bold text-[#A04100] hover:underline"
            >
              Lihat semua ›
            </Link>
          </div>

          {/* Segmented Status Proportion Track */}
          <div
            aria-hidden="true"
            className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-[#FFF0E5]"
          >
            <div
              className="bg-[#F59E0B]"
              style={{ width: `${statusBreakdown.pendingPct}%` }}
            />
            <div
              className="bg-[#A04100]"
              style={{ width: `${statusBreakdown.processingPct}%` }}
            />
            <div
              className="bg-[#059669]"
              style={{ width: `${statusBreakdown.completedPct}%` }}
            />
          </div>

          <div className="mt-4 flex-1">
            {loading && bookings.length === 0 ? (
              <CapybaraLoader label="Memuat pesanan terbaru..." size="sm" />
            ) : activeOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2BFB0] bg-[#FFF8F2] p-6 text-center">
                <p className="text-sm font-semibold text-[#121C2A]">
                  Semua pesanan aktif sudah tertangani
                </p>
                <p className="mt-1 text-xs text-[#5A4136]">
                  Pesanan baru dari pelanggan akan muncul otomatis di sini.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2BFB0]/60">
                {activeOrders.map((order) => (
                  <li key={order.uuid} className="py-3 first:pt-1 last:pb-0">
                    <Link
                      href={`${ROUTES.vendorOrders}/${order.uuid}`}
                      className="group flex items-center justify-between gap-3 rounded-xl p-1.5 -mx-1.5 transition-colors hover:bg-[#FFF8F2]"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-bold text-[#121C2A] group-hover:text-[#A04100]">
                            {order.service?.name ?? bookingCode(order.id)}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLE[order.status]}`}
                          >
                            {bookingStatusLabels[order.status]}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#5A4136]">
                          {order.customer?.name ?? "Pelanggan"} · {orderDate(order.created_at)}
                        </p>
                      </div>
                      <span className="shrink-0 font-display text-sm font-bold tabular-nums text-[#121C2A]">
                        {hideBalance
                          ? "Rp •••"
                          : formatRupiahId(Number(order.total_amount ?? 0))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Bottom-Right: Mobile-Parity Statistics Summary (Mercury "Credit Card" card rhythm) */}
        <section
          aria-label="Ringkasan statistik periode aktif"
          className="flex flex-col justify-between rounded-2xl border border-[#E2BFB0]/85 bg-white p-5 shadow-xs sm:p-6"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#121C2A]">
                Statistik Periode ({STAT_PERIODS.find((p) => p.key === period)?.label})
              </h2>
              <Link
                href={ROUTES.vendorStatistics}
                className="text-xs font-bold text-[#A04100] hover:underline"
              >
                Analisis lengkap ›
              </Link>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2BFB0]/75 bg-[#FFF8F2] p-4">
                <p className="text-xs font-semibold text-[#5A4136]">Total Pesanan</p>
                <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#121C2A]">
                  {formatCountId(totalOrders)}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#5A4136]">
                  {calcPercentChange(totalOrders, stats.previousOrders) !== null
                    ? `${formatPercentChange(calcPercentChange(totalOrders, stats.previousOrders)!)} vs sebelumnya`
                    : `${formatCountId(stats.paidCount)} sudah dibayar`}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2BFB0]/75 bg-[#FFF8F2] p-4">
                <p className="text-xs font-semibold text-[#5A4136]">Rata-rata / Pembayaran</p>
                <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#121C2A]">
                  {hideBalance ? "Rp ••••••" : formatRupiahId(averagePayment)}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#5A4136]">
                  {calcPercentChange(averagePayment, previousAverage) !== null
                    ? `${formatPercentChange(calcPercentChange(averagePayment, previousAverage)!)} vs sebelumnya`
                    : "Dihitung dari pembayaran lunas"}
                </p>
              </div>
            </div>

            {/* Paid conversion ratio bar */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#5A4136]">Rasio pembayaran lunas</span>
                <span className="font-bold tabular-nums text-[#121C2A]">
                  {stats.paidCount} / {totalOrders} ({paidSharePct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FFF0E5]">
                <div
                  className="h-full rounded-full bg-[#A04100] transition-all duration-300"
                  style={{ width: `${paidSharePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2BFB0]/70 pt-4">
            <span className="text-xs text-[#5A4136]">
              Perhitungan sama persis dengan aplikasi mobile (WIB).
            </span>
            <Link
              href={ROUTES.vendorStatistics}
              className="inline-flex min-h-9 items-center rounded-full bg-[#FFF0E5] px-4 text-xs font-bold text-[#7B3200] transition-colors hover:bg-[#A04100] hover:text-white"
            >
              Buka Statistik →
            </Link>
          </div>
        </section>
      </div>

      {/* Compact Services Showcase Row */}
      <section
        aria-label="Layanan saya"
        className="rounded-2xl border border-[#E2BFB0]/85 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#121C2A]">Layanan Saya</h2>
            <p className="text-xs text-[#5A4136]">
              Menampilkan {Math.min(services.length, 4)} dari {services.length} layanan terdaftar
            </p>
          </div>
          <Link
            href={ROUTES.vendorServices}
            className="text-xs font-bold text-[#A04100] hover:underline"
          >
            Kelola layanan ›
          </Link>
        </div>

        {services.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#E2BFB0] bg-[#FFF8F2] p-6 text-center">
            <p className="text-sm font-semibold text-[#121C2A]">Belum ada layanan terdaftar</p>
            <p className="mt-1 text-xs text-[#5A4136]">
              Tambahkan paket MUA, kebaya, penginapan, atau hadiah wisuda agar tampil di katalog JogjaHub.
            </p>
            <Link
              href={ROUTES.vendorServices}
              className="mt-3 inline-flex min-h-10 items-center rounded-full bg-[#A04100] px-4 text-xs font-bold text-white"
            >
              + Tambah layanan pertama
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.slice(0, 4).map((service) => {
              const photoCandidates = getServicePrimaryPhotoCandidates(service);
              const fallbackBox = (
                <div className="flex h-full w-full items-center justify-center p-3 text-center font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#A04100]">
                  {service.subcategory?.name ?? "Layanan"}
                </div>
              );
              return (
                <Link
                  key={service.id}
                  href={ROUTES.vendorServices}
                  className="group overflow-hidden rounded-xl border border-[#E2BFB0]/80 bg-[#FFF8F2] transition-colors hover:border-[#A04100]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFF0E5]">
                    {photoCandidates.length > 0 ? (
                      <ServicePhotoImg
                        candidates={photoCandidates}
                        alt={service.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        fallback={fallbackBox}
                      />
                    ) : (
                      fallbackBox
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-bold text-[#121C2A] group-hover:text-[#A04100]">
                      {service.name}
                    </p>
                    <p className="mt-0.5 text-xs font-bold tabular-nums text-[#7B3200]">
                      {formatRupiahId(Number(service.price))}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
      </>
      )}
    </div>
  );
}
