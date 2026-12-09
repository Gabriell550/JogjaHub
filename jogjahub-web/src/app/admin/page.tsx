"use client";

import { useEffect, useState } from "react";
import { CapybaraLoader } from "@/src/components/shared/CapybaraLoader";
import { adminApi } from "@/src/features/admin/services/adminApi";
import type { AdminBooking, DashboardSummary } from "@/src/features/admin/types";

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentBookings, setRecentBookings] = useState<AdminBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [summaryRes, bookingsRes] = await Promise.all([
          adminApi.getSummary(),
          adminApi.getBookings(),
        ]);
        if (!active) return;
        setSummary(summaryRes.data);
        setRecentBookings(adminApi.unwrapList(bookingsRes.data).slice(0, 5));
      } catch (err) {
        console.log("Gagal memuat dashboard admin:", err);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    load();
    // Polling tiap 30 detik sebagai pengganti WebSocket (backend belum punya broadcasting).
    const interval = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const cards = summary
    ? [
        { label: "Total Customer", value: summary.customers_total, tone: "border-[#E2BFB0] bg-[#FFFCF8] text-[#121C2A]" },
        { label: "Total Tenant", value: summary.tenants_total, tone: "border-[#E2BFB0] bg-[#FFFCF8] text-[#121C2A]" },
        { label: "Tenant Pending", value: summary.tenants_pending, tone: "border-[#A04100] bg-[#FFF0E5] text-[#7B3200]" },
        { label: "Tenant Approved", value: summary.tenants_approved, tone: "border-[#E2BFB0] bg-[#FFFCF8] text-[#121C2A]" },
        { label: "Booking Pending", value: summary.bookings_pending, tone: "border-[#E2BFB0] bg-[#FFF0E5] text-[#7B3200]" },
        { label: "Booking Confirmed", value: summary.bookings_confirmed, tone: "border-[#E2BFB0] bg-[#FFFCF8] text-[#121C2A]" },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="border-b border-[#E2BFB0] pb-4">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#A04100]">Ringkasan operasional</p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[#121C2A] sm:text-4xl">Dashboard Admin</h1>
      </header>

      {isLoading && !summary ? (
        <div className="border border-[#E2BFB0] bg-[#FFFCF8] py-8">
          <CapybaraLoader label="Memuat dashboard admin..." size="md" />
        </div>
      ) : (
        <>
          <div className="border border-[#121C2A] bg-[#1E293B] p-6 text-[#FFF8F2]">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.105em] text-[#F2DCD0]">Booking hari ini</p>
            <p className="font-display mt-2 text-4xl font-extrabold text-[#FFF8F2] sm:text-5xl">{summary?.bookings_today ?? "-"}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <div key={card.label} className={`border p-5 ${card.tone}`}>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#5A4136]">{card.label}</p>
                <p className="font-display mt-2 text-3xl font-extrabold">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="border border-[#E2BFB0] bg-[#FFFCF8] p-6">
            <h2 className="font-display text-xl font-bold text-[#121C2A]">Transaksi Terbaru</h2>
            <ul className="mt-4 divide-y divide-[#E2BFB0]">
              {recentBookings.map((booking) => (
                <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-sm">
                  <div>
                    <p className="font-semibold text-[#121C2A]">{booking.service?.name ?? "-"}</p>
                    <p className="text-[#5A4136]">{booking.customer?.name ?? "-"} · {booking.service?.tenant?.business_name ?? "-"}</p>
                  </div>
                  <span className="border border-[#E2BFB0] bg-[#FFF0E5] px-3 py-1 font-mono text-xs font-bold text-[#7B3200]">{booking.status}</span>
                </li>
              ))}
              {recentBookings.length === 0 ? <p className="py-4 text-sm text-[#5A4136]">Belum ada transaksi.</p> : null}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
