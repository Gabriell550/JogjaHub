export interface BookingRecord {
  id: number;
  uuid: string;
  status: 'pending' | 'confirmed' | 'awaiting_completion_confirmation' | 'completed' | 'cancelled';
  tenant_viewed_at?: string | null;
  fulfilled_at?: string | null;
  completed_at?: string | null;
  issue_reported_at?: string | null;
  issue_resolved_at?: string | null;
  issue_resolution?: string | null;
  demo_pickup?: boolean;
  completion_issue?: string | null;
  completion_reminded_at?: string | null;
  completion_conversation_id?: number | null;
  can_mark_fulfilled?: boolean;
  whatsapp_url?: string;
  created_at?: string;
  check_in_date?: string;
  check_out_date?: string;
  nights?: number;
  total_amount?: number | string;
  service?: {
    id: number;
    name: string;
    price?: number | string;
    subcategory?: { name: string };
    tenant?: { uuid?: string; business_name: string; logo_url?: string; address?: { city?: string } };
  };
  customer?: { name: string; avatar_url?: string };
  slot?: { slot_date: string; start_time: string };
  review?: { rating: number; comment?: string };
  payment?: {
    status?: string;
    payment_url?: string;
    payment_proof_url?: string | null;
    expires_at?: string;
    paid_at?: string;
    fund_status?: DemoFundStatus | null;
    platform_fee?: number | string | null;
    net_amount?: number | string | null;
    payout_destination?: string | null;
    payout_waiting_for_destination?: boolean;
  };
}

export type DemoFundStatus = 'held' | 'processing' | 'simulated' | 'failed';

export const fundStatusLabel: Record<DemoFundStatus, string> = {
  held: 'Ditahan',
  processing: 'Dalam pencairan',
  simulated: 'Pencairan disimulasikan',
  failed: 'Pencairan bermasalah',
};

export const bookingStatusLabel: Record<BookingRecord['status'], string> = {
  pending: 'Perlu diproses',
  confirmed: 'Dikonfirmasi',
  awaiting_completion_confirmation: 'Menunggu konfirmasi selesai',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function bookingLabel(booking: BookingRecord) {
  return 'JH-' + String(booking.id).padStart(4, '0');
}

export function fulfillmentLabel(booking: BookingRecord) {
  if (booking.demo_pickup) return 'Siap diambil';
  if (booking.payment?.fund_status && !booking.slot && !booking.check_in_date) return 'Siap diantar';
  return 'Selesai dikerjakan';
}

export function customerOrderStatus(booking: BookingRecord) {
  switch (booking.status) {
    case 'pending': return booking.payment?.status === 'paid' ? 'Menunggu tenant' : paymentLabel(booking);
    case 'confirmed': return 'Diproses tenant';
    case 'awaiting_completion_confirmation': return fulfillmentLabel(booking);
    default: return bookingStatusLabel[booking.status];
  }
}

export function paymentLabel(booking: BookingRecord) {
  if (booking.payment?.fund_status) return 'Lunas · Pembayaran demo';
  if (booking.payment?.status === 'paid') return 'Lunas';
  if (booking.payment?.status === 'expired') return 'Pembayaran kedaluwarsa';
  if (booking.status === 'cancelled') return 'Pesanan dibatalkan';
  if (booking.whatsapp_url) return 'Transaksi via WhatsApp';
  if (booking.payment?.status === 'pending') return 'Menunggu pembayaran';
  return 'Status pembayaran belum tersedia';
}

export function paidReceipt(booking: BookingRecord) {
  if (booking.payment?.status !== 'paid' || booking.status === 'cancelled') return;
  return {
    orderCode: bookingLabel(booking),
    serviceName: booking.service?.name ?? 'Layanan',
    vendorName: booking.service?.tenant?.business_name,
    amount: booking.total_amount ?? undefined,
    demo: !!booking.payment.fund_status,
  };
}
