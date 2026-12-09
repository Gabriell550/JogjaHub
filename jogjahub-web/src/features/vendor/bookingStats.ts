import { apiGet, type Page } from "@/src/lib/api";
import type { BookingResource } from "@/src/types/booking";
import type { Service } from "@/src/types/service";

export type PeriodKey = "today" | "week" | "month" | "year";

export const STAT_PERIODS: readonly { key: PeriodKey; label: string }[] = [
  { key: "today", label: "Hari Ini" },
  { key: "week", label: "Minggu" },
  { key: "month", label: "Bulan" },
  { key: "year", label: "Tahun" },
];

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const WIB_OFFSET_MS = 7 * HOUR_MS;

const dateLabelFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  dateStyle: "full",
});
const rangeDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const monthLabelFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});

export interface BookingStatsResult {
  periodLabel: string;
  labels: string[];
  revenue: number[];
  orders: number[];
  paidCounts: number[];
  previousRevenue: number;
  previousOrders: number;
  previousPaidCount: number;
  paidCount: number;
}

/**
 * Exact WIB period bucketing ported from jogjahub-mobile (`bookingStats.ts`),
 * using UTC arithmetic after shifting timestamps by +7h (Asia/Jakarta).
 */
export function getBookingStats(
  bookings: readonly BookingResource[],
  period: PeriodKey,
  now = Date.now(),
): BookingStatsResult {
  const local = new Date(now + WIB_OFFSET_MS);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const date = local.getUTCDate();
  const today = Date.UTC(year, month, date);
  const monday = today - (((local.getUTCDay() + 6) % 7) * DAY_MS);
  const weekYear = new Date(monday + 3 * DAY_MS).getUTCFullYear();
  const weekNumber =
    Math.floor((monday + 3 * DAY_MS - Date.UTC(weekYear, 0, 1)) / (7 * DAY_MS)) + 1;

  const periodLabels: Record<PeriodKey, string> = {
    today: dateLabelFormatter.format(today),
    week: `Minggu ke-${weekNumber} · ${rangeDateFormatter.format(monday)} - ${rangeDateFormatter.format(monday + 6 * DAY_MS)}`,
    month: monthLabelFormatter.format(today),
    year: `Tahun ${year}`,
  };

  const monthStart = Date.UTC(year, month, 1);
  const ranges: Record<PeriodKey, { labels: string[]; starts: number[]; previous: number }> = {
    today: {
      labels: ["00-06", "06-12", "12-18", "18-24"],
      starts: [0, 6, 12, 18, 24].map((h) => today + h * HOUR_MS),
      previous: today - DAY_MS,
    },
    week: {
      labels: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
      starts: Array.from({ length: 8 }, (_, index) => monday + index * DAY_MS),
      previous: monday - 7 * DAY_MS,
    },
    month: {
      labels: ["1-7", "8-14", "15-21", "22-akhir"],
      starts: [
        monthStart,
        monthStart + 7 * DAY_MS,
        monthStart + 14 * DAY_MS,
        monthStart + 21 * DAY_MS,
        Date.UTC(year, month + 1, 1),
      ],
      previous: Date.UTC(year, month - 1, 1),
    },
    year: {
      labels: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
      starts: Array.from({ length: 13 }, (_, index) => Date.UTC(year, index, 1)),
      previous: Date.UTC(year - 1, 0, 1),
    },
  };

  const { labels, starts, previous } = ranges[period];
  const revenue = labels.map(() => 0);
  const orders = labels.map(() => 0);
  const paidCounts = labels.map(() => 0);

  let previousRevenue = 0;
  let previousOrders = 0;
  let previousPaidCount = 0;
  let paidCount = 0;

  const bucketFor = (timestamp: number) =>
    labels.findIndex((_, index) => timestamp >= starts[index] && timestamp < starts[index + 1]);

  for (const booking of bookings) {
    const createdAt = Date.parse(booking.created_at ?? "") + WIB_OFFSET_MS;
    if (Number.isFinite(createdAt)) {
      const orderBucket = bucketFor(createdAt);
      if (orderBucket >= 0) {
        orders[orderBucket] += 1;
      } else if (createdAt >= previous && createdAt < starts[0]) {
        previousOrders += 1;
      }
    }

    if (booking.payment?.status !== "paid") continue;
    const paidAtSource = booking.payment.paid_at ?? booking.created_at ?? "";
    const paidAt = Date.parse(paidAtSource) + WIB_OFFSET_MS;
    if (!Number.isFinite(paidAt)) continue;

    const amount = Number(booking.total_amount ?? booking.payment.amount ?? 0);
    const paymentBucket = bucketFor(paidAt);
    if (paymentBucket >= 0) {
      revenue[paymentBucket] += amount;
      paidCount += 1;
      paidCounts[paymentBucket] += 1;
    } else if (paidAt >= previous && paidAt < starts[0]) {
      previousRevenue += amount;
      previousPaidCount += 1;
    }
  }

  return {
    periodLabel: periodLabels[period],
    labels,
    revenue,
    orders,
    paidCounts,
    previousRevenue,
    previousOrders,
    previousPaidCount,
    paidCount,
  };
}

export function calcAverage(total: number, count: number): number {
  return count > 0 ? total / count : 0;
}

export function calcPercentChange(current: number, previous: number): number | null {
  return previous > 0 ? (current / previous - 1) * 100 : null;
}

const percentFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatPercentChange(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${percentFormatter.format(rounded || 0)}%`;
}

export function formatCountId(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

export function formatRupiahId(value: number): string {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

export async function loadAllTenantBookings(
  signal?: AbortSignal,
  bypassCache = false,
): Promise<BookingResource[]> {
  const map = new Map<string, BookingResource>();
  const first = await apiGet<Page<BookingResource>>(
    "/tenant/bookings?page=1&per_page=100",
    signal,
    { bypassCache },
  );
  for (const item of first.data ?? []) {
    map.set(item.uuid || String(item.id), item);
  }

  const lastPage = Math.min(first.meta?.last_page ?? 1, 10);
  if (lastPage > 1) {
    const remainingPages = Array.from({ length: lastPage - 1 }, (_, idx) => idx + 2);
    const pages = await Promise.all(
      remainingPages.map((p) =>
        apiGet<Page<BookingResource>>(`/tenant/bookings?page=${p}&per_page=100`, signal, {
          bypassCache,
        }),
      ),
    );
    for (const response of pages) {
      for (const item of response.data ?? []) {
        map.set(item.uuid || String(item.id), item);
      }
    }
  }

  return [...map.values()].sort(
    (a, b) => Date.parse(b.created_at ?? "") - Date.parse(a.created_at ?? "") || b.id - a.id,
  );
}

export interface EarningsSummary {
  disbursedTotal: number;
  heldTotal: number;
  waitingDestinationCount: number;
  entries: BookingResource[];
}

export async function loadTenantEarningsSummary(
  signal?: AbortSignal,
  bypassCache = false,
): Promise<EarningsSummary> {
  const map = new Map<string, BookingResource>();
  const first = await apiGet<Page<BookingResource>>(
    "/tenant/demo-earnings?page=1&per_page=100",
    signal,
    { bypassCache },
  );
  for (const item of first.data ?? []) {
    map.set(item.uuid || String(item.id), item);
  }

  const lastPage = Math.min(first.meta?.last_page ?? 1, 10);
  if (lastPage > 1) {
    const remainingPages = Array.from({ length: lastPage - 1 }, (_, idx) => idx + 2);
    const pages = await Promise.all(
      remainingPages.map((p) =>
        apiGet<Page<BookingResource>>(`/tenant/demo-earnings?page=${p}&per_page=100`, signal, {
          bypassCache,
        }),
      ),
    );
    for (const response of pages) {
      for (const item of response.data ?? []) {
        map.set(item.uuid || String(item.id), item);
      }
    }
  }

  let disbursedTotal = 0;
  let heldTotal = 0;
  let waitingDestinationCount = 0;
  const entries = [...map.values()];

  for (const order of entries) {
    const payment = order.payment;
    const net = Number(payment?.net_amount ?? order.total_amount ?? 0);
    if (payment?.fund_status === "simulated") {
      disbursedTotal += net;
    } else if (payment?.fund_status === "held" || payment?.fund_status === "processing") {
      heldTotal += net;
    }
    if (payment?.payout_waiting_for_destination) {
      waitingDestinationCount += 1;
    }
  }

  return { disbursedTotal, heldTotal, waitingDestinationCount, entries };
}

export async function loadAllTenantServices(
  signal?: AbortSignal,
  bypassCache = false,
): Promise<Service[]> {
  const map = new Map<number, Service>();
  const first = await apiGet<Page<Service>>("/tenant/services?page=1", signal, { bypassCache });
  for (const item of first.data ?? []) {
    map.set(item.id, item);
  }

  const lastPage = Math.min(first.meta?.last_page ?? 1, 5);
  if (lastPage > 1) {
    const remainingPages = Array.from({ length: lastPage - 1 }, (_, idx) => idx + 2);
    const pages = await Promise.all(
      remainingPages.map((p) =>
        apiGet<Page<Service>>(`/tenant/services?page=${p}`, signal, { bypassCache }),
      ),
    );
    for (const response of pages) {
      for (const item of response.data ?? []) {
        map.set(item.id, item);
      }
    }
  }

  return [...map.values()];
}
