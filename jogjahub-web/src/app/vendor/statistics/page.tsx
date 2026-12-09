"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ROUTES } from "@/src/constants/routes";
import { usePortalProfile } from "@/src/features/vendor/portalProfile";
import { requestMessage } from "@/src/hooks/useApiRequest";
import { loadAllTenantBookings } from "@/src/features/vendor/bookingStats";
import { TenantStatisticsCards } from "@/src/features/vendor/components/TenantStatisticsCards";
import type { BookingResource } from "@/src/types/booking";

export default function VendorStatisticsPage() {
  const { profile, hideBalance } = usePortalProfile();
  const [records, setRecords] = useState<BookingResource[]>([]);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedTick, setLoadedTick] = useState(-1);

  const loading = loadedTick !== reloadTick;

  useEffect(() => {
    const controller = new AbortController();

    loadAllTenantBookings(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setRecords(list);
        setError("");
        setLoadedTick(reloadTick);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(requestMessage(err));
        setLoadedTick(reloadTick);
      });

    return () => controller.abort();
  }, [reloadTick]);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.105em] text-[#A04100]">
            Statistik Toko · {profile.business_name}
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-[-0.03em] text-[#121C2A] sm:text-3xl">
            Statistik & Performa
          </h1>
          <p className="mt-1 text-sm text-[#5A4136]">
            Total pendapatan, jumlah pesanan, dan rata-rata per pembayaran dalam zona waktu WIB.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={ROUTES.vendor}
            className="inline-flex min-h-10 items-center rounded-full border border-[#E2BFB0] bg-white px-4 text-xs font-semibold text-[#121C2A] hover:bg-[#FFF0E5]"
          >
            ← Kembali ke Home
          </Link>
          <button
            type="button"
            disabled={loading}
            onClick={() => setReloadTick((value) => value + 1)}
            className="inline-flex min-h-10 items-center rounded-full bg-[#A04100] px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55"
          >
            {loading ? "Memuat..." : "Muat ulang"}
          </button>
        </div>
      </header>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B91C1C]/35 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <p>Statistik gagal dimuat: {error}</p>
          <button
            type="button"
            onClick={() => setReloadTick((value) => value + 1)}
            className="rounded-full border border-[#991B1B] px-3.5 py-1.5 text-xs font-bold"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {loading && records.length === 0 ? (
        <div role="status" className="grid gap-5">
          <div className="h-72 rounded-2xl border border-[#E2BFB0]/70 bg-white p-6">
            <div className="h-4 w-32 rounded bg-[#FFF0E5]" />
            <div className="mt-3 h-9 w-48 rounded bg-[#FFF0E5]" />
            <div className="mt-6 h-40 rounded-xl bg-[#FFF8F2]" />
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="h-64 rounded-2xl border border-[#E2BFB0]/70 bg-white" />
            <div className="h-64 rounded-2xl border border-[#E2BFB0]/70 bg-white" />
          </div>
        </div>
      ) : (
        <>
          {!error && records.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2BFB0] bg-white p-6 text-sm text-[#5A4136]">
              Belum ada transaksi untuk dihitung. Grafik di bawah akan terisi otomatis segera setelah pesanan masuk.
            </div>
          ) : null}
          <TenantStatisticsCards
            records={records}
            initialPeriod="week"
            hideBalance={hideBalance}
          />
        </>
      )}
    </section>
  );
}
