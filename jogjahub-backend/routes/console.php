<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;
use App\Models\Booking;
use App\Enums\BookingStatus;
use App\Services\DemoEscrowService;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('bookings:remind-completion', function () {
    $now = now();
    Booking::where('status', BookingStatus::AWAITING_COMPLETION->value)
        ->where('fulfilled_at', '<=', $now->copy()->subHours(max(1, (int) config('booking.completion_reminder_hours'))))
        ->where(fn ($query) => $query->whereNull('issue_reported_at')->orWhereNotNull('issue_resolved_at'))
        ->whereNull('completion_reminded_at')
        ->update(['completion_reminded_at' => $now]);
})->purpose('Add a single completion reminder to customer order activity');

Schedule::command('bookings:remind-completion')->hourly();

Artisan::command('bookings:advance-demo-payouts', function () {
    app(DemoEscrowService::class)->reconcile();
})->purpose('Advance eligible demo payouts');

Schedule::command('bookings:advance-demo-payouts')->everyMinute();

Artisan::command('bookings:auto-confirm-completion', function () {
    $escrow = app(DemoEscrowService::class);
    $cutoff = now()->subDays(2);

    // Otomatis konfirmasi pesanan yang sudah ditandai selesai > 2 hari tanpa komplain terbuka
    Booking::where('status', BookingStatus::AWAITING_COMPLETION->value)
        ->where('fulfilled_at', '<=', $cutoff)
        ->where(fn ($query) => $query->whereNull('issue_reported_at')->orWhereNotNull('issue_resolved_at'))
        ->eachById(function (Booking $booking) use ($escrow) {
            DB::transaction(function () use ($booking, $escrow) {
                $locked = Booking::query()->lockForUpdate()->find($booking->id);
                if (!$locked || $locked->status !== BookingStatus::AWAITING_COMPLETION->value || $locked->hasOpenCompletionIssue()) {
                    return;
                }
                $locked->status = BookingStatus::COMPLETED->value;
                $locked->completed_at = now();
                $locked->save();
                $escrow->advance($locked);
            }, 3);
        });
})->purpose('Auto-confirm bookings awaiting completion for more than 2 days');

Schedule::command('bookings:auto-confirm-completion')->hourly();
