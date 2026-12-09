"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, apiGet, type Page } from "@/src/lib/api";
import { ROUTES } from "@/src/constants/routes";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";
import { useAuth } from "@/src/hooks/useAuth";
import type { BookingResource } from "@/src/types/booking";
import { bookingCode, bookingSchedule, bookingStatusLabels, rupiah } from "@/src/features/booking/bookingDisplay";

type BookingsView = "active" | "history";

const PAGE_SIZE = 15;

function formattedDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(value));
}

export function CustomerBookingsPage({ view }: { view: BookingsView }) {
  const { logout } = useAuth();
  const [bookings, setBookings] = useState<BookingResource[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestNumber, setRequestNumber] = useState(0);
  const isHistory = view === "history";

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      const loadBookings = async () => {
        setLoading(true);
        setError("");

        try {
          const bypassCache = requestNumber > 0;
          const firstPage = await apiGet<Page<BookingResource>>(
            "/customer/bookings?page=1&per_page=100",
            controller.signal,
            { bypassCache },
          );
          const allBookings = [...firstPage.data];

          const lastPage = Math.min(firstPage.meta.last_page, 10);
          if (lastPage > 1) {
            const extraPages = await Promise.all(
              Array.from({ length: lastPage - 1 }, (_, idx) =>
                apiGet<Page<BookingResource>>(
                  `/customer/bookings?page=${idx + 2}&per_page=100`,
                  controller.signal,
                  { bypassCache },
                ),
              ),
            );
            extraPages.forEach((response) => allBookings.push(...response.data));
          }

          if (!controller.signal.aborted) setBookings(allBookings);
        } catch (requestError: unknown) {
          if (!controller.signal.aborted) {
            if (requestError instanceof ApiError && requestError.status === 401) logout();
            setError(requestError instanceof Error ? requestError.message : "Pesanan gagal dimuat.");
          }
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      };

      void loadBookings();
    }, 0);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [requestNumber, logout]);

  const visibleBookings = bookings.filter((booking) =>
    (booking.status === "cancelled" || booking.status === "completed") === isHistory);
  const pageCount = Math.max(1, Math.ceil(visibleBookings.length / PAGE_SIZE));
  const pageBookings = visibleBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <section className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-3 border-b border-[var(--customer-border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[var(--customer-primary)]">Akun customer</p>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--customer-text)]">
            {isHistory ? "Riwayat" : "Pesanan Saya"}
          </h1>
          <p className="mt-2 text-sm text-[var(--customer-muted)]">
            {isHistory
              ? "Pesanan yang selesai atau dibatalkan."
              : "Pesanan yang masih berjalan atau menunggu konfirmasi selesai."}
          </p>
        </div>
        <Link
          href={ROUTES.dashboard}
          className="inline-flex min-h-11 items-center justify-center border border-[#8E7164] bg-[var(--customer-surface)] px-5 text-sm font-semibold text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--customer-primary)]"
        >
          Cari layanan
        </Link>
      </div>

      {loading ? (
        <div className="border border-[var(--customer-border)] bg-[var(--customer-surface)] py-6">
          <CapybaraLoader label="Memuat pesanan..." size="md" />
        </div>
      ) : error ? (
        <div role="alert" className="border border-[#BA1A1A]/40 bg-[#FFF0EE] p-8 text-center">
          <h2 className="font-display text-lg font-bold text-[#8F1712]">{isHistory ? "Riwayat belum dapat dimuat" : "Pesanan belum dapat dimuat"}</h2>
          <p className="mt-2 text-sm text-[#8F1712]">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setRequestNumber((current) => current + 1);
            }}
            className="mt-4 inline-flex min-h-11 items-center border border-[#121C2A] bg-[#FF6B00] px-5 font-bold text-[#121C2A] hover:bg-[#E85F00]"
          >
            Coba lagi
          </button>
        </div>
      ) : pageBookings.length === 0 ? (
        <div className="border border-dashed border-[#8E7164] bg-[var(--customer-surface)] p-10 text-center">
          <h2 className="font-display text-xl font-bold text-[var(--customer-text)]">
            {isHistory ? "Belum ada riwayat pesanan" : "Belum ada pesanan aktif"}
          </h2>
          <p className="mt-2 text-sm text-[var(--customer-muted)]">
            {isHistory ? "Pesanan yang selesai atau dibatalkan akan muncul di sini." : "Booking yang masih berjalan akan muncul di sini."}
          </p>
          {!isHistory ? (
            <Link
              href={ROUTES.dashboard}
              className="mt-5 inline-flex min-h-11 items-center justify-center border border-[#121C2A] bg-[#FF6B00] px-5 text-sm font-bold text-[#121C2A] hover:bg-[#E85F00]"
            >
              Cari layanan
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <ul className="space-y-4">
            {pageBookings.map((booking) => (
              <li key={booking.uuid} className="border border-[var(--customer-border)] bg-[var(--customer-surface)] p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[var(--customer-primary)]">
                      {bookingCode(booking.id)}
                    </p>
                    <h2 className="font-display mt-2 text-lg font-bold text-[var(--customer-text)]">
                      {booking.service?.name ?? "Layanan"}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--customer-muted)]">
                      {booking.service?.tenant?.business_name ?? "Vendor JogjaHub"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex min-h-8 w-fit items-center border px-3 font-mono text-xs font-bold ${
                      booking.status === "confirmed" || booking.status === "completed"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : booking.status === "cancelled"
                          ? "border-[#E2BFB0] bg-[#FFF8F2] text-[#5A4136]"
                          : "border-[#E2BFB0] bg-[#FFF0E5] text-[#7B3200]"
                    }`}
                  >
                    {booking.status === "pending"
                      ? booking.payment?.status === "paid"
                        ? "Menunggu tenant"
                        : "Menunggu pembayaran"
                      : bookingStatusLabels[booking.status]}
                  </span>
                </div>
                <div className="mt-4 grid gap-2 border-t border-[var(--customer-border)] pt-4 text-sm text-[var(--customer-text)] sm:grid-cols-2">
                  <p><span className="font-semibold text-[var(--customer-muted)]">Total pesanan</span> {rupiah(booking.total_amount)}</p>
                  <p><span className="font-semibold text-[var(--customer-muted)]">Dibuat:</span> {formattedDate(booking.created_at)}</p>
                  <p><span className="font-semibold text-[var(--customer-muted)]">Jadwal</span> {bookingSchedule(booking)}</p>
                </div>
                <Link
                  href={`${ROUTES.dashboardOrders}/${booking.uuid}`}
                  className="mt-4 inline-flex min-h-11 items-center font-semibold text-[var(--customer-primary)] underline-offset-4 hover:underline"
                >
                  Lihat detail pesanan
                </Link>
              </li>
            ))}
          </ul>
          {pageCount > 1 ? (
            <nav aria-label={isHistory ? "Halaman riwayat pesanan" : "Halaman pesanan"} className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="min-h-11 border border-[#8E7164] bg-[var(--customer-surface)] px-4 text-sm font-semibold text-[var(--customer-text)] hover:bg-[var(--customer-primary-soft)] disabled:opacity-50"
              >
                Sebelumnya
              </button>
              <span aria-live="polite" className="text-sm text-[var(--customer-muted)]">Halaman {page} dari {pageCount}</span>
              <button
                type="button"
                disabled={page >= pageCount}
                onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                className="min-h-11 border border-[#121C2A] bg-[#121C2A] px-4 text-sm font-semibold text-[#FFF8F2] hover:bg-[#1E293B] disabled:opacity-50"
              >
                Selanjutnya
              </button>
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
