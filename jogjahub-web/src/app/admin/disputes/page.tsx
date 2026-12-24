"use client";

import { useState } from "react";
import { apiPost, type Page } from "@/src/lib/api";
import { useApiAction, useApiQuery } from "@/src/hooks/useApiRequest";
import { ActionButton, Field, fieldClass, linkClass, LoadingData, PageHeading, Pagination, panelClass, RequestError } from "@/src/components/shared/OperationsUi";
import { BookingSummary, CompletionIssue } from "@/src/features/booking/BookingSummary";
import { bookingCode, hasOpenIssue } from "@/src/features/booking/bookingDisplay";
import type { BookingResource } from "@/src/types/booking";

function PendingPaymentCard({ booking, onConfirmed }: { booking: BookingResource; onConfirmed: () => void }) {
  const { busy, error, run } = useApiAction();
  const proofUrl = booking.payment?.payment_proof_url;

  function confirm() {
    void run(async () => {
      await apiPost(`/admin/bookings/${booking.uuid}/confirm-payment`);
      onConfirmed();
    });
  }

  return (
    <li className={`${panelClass} space-y-4`}>
      <div>
        <h3 className="font-display text-lg font-semibold">{bookingCode(booking.id)}</h3>
        {booking.service?.tenant?.business_name && <p className="mt-1 text-sm text-[#5A4136]">{booking.service.tenant.business_name}</p>}
      </div>
      <BookingSummary booking={booking} />
      {proofUrl ? (
        <div className="space-y-2">
          <a href={proofUrl} target="_blank" rel="noreferrer" className={linkClass}>Lihat bukti pembayaran</a>
        </div>
      ) : (
        <p className="text-sm text-[#5A4136]">Customer belum mengunggah bukti pembayaran.</p>
      )}
      <RequestError message={error} />
      <ActionButton disabled={busy || !proofUrl} onClick={confirm}>
        {busy ? "Memproses..." : "Konfirmasi Pembayaran"}
      </ActionButton>
    </li>
  );
}

function EscrowCase({ booking, onSaved }: { booking: BookingResource; onSaved: () => void }) {
  const [resolution, setResolution] = useState("");
  const { busy, error, run } = useApiAction();
  const openIssue = hasOpenIssue(booking);
  const payment = booking.payment;
  const endpoint = `/admin/bookings/${booking.uuid}`;

  function submit(operation: string, payload?: { resolution: string }) {
    void run(async () => {
      await apiPost(`${endpoint}/${operation}`, payload);
      onSaved();
    });
  }

  return (
    <li className={`${panelClass} space-y-4`}>
      <div>
        <h2 className="font-display text-xl font-semibold">{bookingCode(booking.id)}</h2>
        {booking.service?.tenant?.business_name && <p className="mt-1 text-sm text-[#5A4136]">{booking.service.tenant.business_name}</p>}
      </div>
      <BookingSummary booking={booking} />
      <CompletionIssue booking={booking} />
      {payment?.payout_waiting_for_destination && <p className="text-sm">Tenant perlu menyimpan tujuan pencairan di Manajemen Akun.</p>}
      <RequestError message={error} />
      {openIssue ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          if (resolution.trim()) submit("resolve-completion-issue", { resolution: resolution.trim() });
        }}>
          <Field label="Catatan penyelesaian"><textarea className={fieldClass} rows={3} required maxLength={1000} value={resolution} onChange={(event) => setResolution(event.target.value)} /></Field>
          <ActionButton type="submit" disabled={busy || !resolution.trim()}>Selesaikan kendala</ActionButton>
        </form>
      ) : payment?.fund_status === "failed" && (
        <ActionButton disabled={busy} onClick={() => submit("retry-demo-payout")}>Coba lagi pencairan</ActionButton>
      )}
    </li>
  );
}

export default function AdminDisputesPage() {
  const [page, setPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const query = useApiQuery<Page<BookingResource>>(`/admin/demo-escrow-cases?page=${page}`);
  const pendingQuery = useApiQuery<Page<BookingResource>>(`/admin/bookings?status=pending&page=${pendingPage}`);
  const result = query.data;
  const pendingResult = pendingQuery.data;

  function reloadAfterAction() {
    if (page > 1 && result?.data.length === 1) setPage(page - 1);
    query.reload();
  }

  function reloadPending() {
    if (pendingPage > 1 && pendingResult?.data.length === 1) setPendingPage(pendingPage - 1);
    pendingQuery.reload();
    query.reload();
  }

  return (
    <section className="mx-auto max-w-5xl space-y-8">
      <div className="space-y-4">
        <PageHeading title="Verifikasi Pembayaran">
          <ActionButton disabled={pendingQuery.loading} onClick={pendingQuery.reload}>Muat ulang</ActionButton>
        </PageHeading>
        <p className="text-sm text-[#5A4136]">Cek mutasi QRIS JogjaHub sebelum mengonfirmasi. Setelah dikonfirmasi, dana ditahan di escrow dan pesanan diteruskan ke tenant.</p>
        {pendingQuery.loading && <LoadingData />}
        <RequestError message={pendingQuery.error} retry={pendingQuery.reload} />
        {pendingResult && (
          <>
            {pendingResult.data.length ? <ul className="space-y-4">{pendingResult.data.map((booking) => <PendingPaymentCard key={booking.uuid} booking={booking} onConfirmed={reloadPending} />)}</ul>
              : <p className={panelClass}>Tidak ada pembayaran yang menunggu verifikasi.</p>}
            <Pagination current={pendingResult.meta.current_page} last={pendingResult.meta.last_page} onChange={setPendingPage} />
          </>
        )}
      </div>

      <div className="space-y-4">
        <PageHeading title="Monitoring Escrow">
          <ActionButton disabled={query.loading} onClick={query.reload}>Muat ulang</ActionButton>
        </PageHeading>
        {query.loading && <LoadingData />}
        <RequestError message={query.error} retry={query.reload} />
        {result && (
          <>
            {result.data.length ? <ul className="space-y-4">{result.data.map((booking) => <EscrowCase key={booking.uuid} booking={booking} onSaved={reloadAfterAction} />)}</ul>
              : <p className={panelClass}>Belum ada kasus escrow yang perlu ditangani.</p>}
            <Pagination current={result.meta.current_page} last={result.meta.last_page} onChange={setPage} />
          </>
        )}
      </div>
    </section>
  );
}
