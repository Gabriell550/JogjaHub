<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\BookingStatus;
use App\Enums\DemoFundStatus;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Http\Resources\BookingResource;
use App\Services\DemoEscrowService;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function escrowCases(DemoEscrowService $escrow)
    {
        $escrow->reconcile();
        $cases = Booking::query()
            ->whereHas('payment', fn ($payment) => $payment->whereNotNull('fund_status'))
            ->where(fn ($orders) => $orders
                ->where(fn ($reported) => $reported->whereNotNull('issue_reported_at')->whereNull('issue_resolved_at'))
                ->orWhereHas('payment', fn ($failed) => $failed->where('fund_status', DemoFundStatus::FAILED->value))
                ->orWhere(fn ($waiting) => $waiting->whereNotNull('completed_at')
                    ->whereHas('payment', fn ($held) => $held->where('fund_status', DemoFundStatus::HELD->value))))
            ->with(['customer:id,name,email', 'service.tenant', 'payment'])
            ->latest('id')
            ->paginate(15);

        return BookingResource::collection($cases);
    }

    public function index(Request $request)
    {
        $bookings = Booking::with([
                'customer:id,name,email',
                'service.tenant:id,business_name',
                'slot',
                'slots',
                'payment',
            ])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->date_from, fn($q) => $q->whereDate('created_at', '>=', $request->date_from))
            ->when($request->date_to, fn($q) => $q->whereDate('created_at', '<=', $request->date_to))
            ->latest()
            ->paginate(20);

        return BookingResource::collection($bookings)->additional(['success' => true]);
    }

    /**
     * Konfirmasi pembayaran QRIS/transfer manual oleh admin JogjaHub.
     */
    public function confirmPayment(Booking $booking)
    {
        if ($booking->status !== BookingStatus::PENDING->value) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya booking berstatus pending yang bisa dikonfirmasi.',
            ], 422);
        }

        $payment = $booking->payment;

        if (!$payment || !$payment->payment_proof_url) {
            return response()->json([
                'success' => false,
                'message' => 'Customer belum mengupload bukti pembayaran. Mohon tunggu.',
            ], 422);
        }

        $payment->update([
            'status'      => 'paid',
            'paid_at'     => now(),
            'fund_status' => DemoFundStatus::HELD->value,
        ]);

        $booking->update(['status' => BookingStatus::CONFIRMED->value]);

        return response()->json([
            'success' => true,
            'message' => 'Pembayaran berhasil dikonfirmasi. Dana ditahan di escrow dan booking terkonfirmasi.',
            'data'    => new BookingResource($booking->fresh(['customer:id,name,email', 'service.tenant', 'slot', 'slots', 'payment'])),
        ]);
    }
}
