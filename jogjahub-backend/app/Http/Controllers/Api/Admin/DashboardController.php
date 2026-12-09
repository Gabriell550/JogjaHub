<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\BookingStatus;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\TenantProfile;
use App\Models\User;

class DashboardController extends Controller
{
    public function summary()
    {
        $today = now()->toDateString();
        $accepted = BookingStatus::accepted();
        $acceptedPlaceholders = implode(',', array_fill(0, count($accepted), '?'));

        $customersTotal = User::where('role', 'customer')->count();

        $tenantStats = TenantProfile::query()
            ->selectRaw("
                COUNT(*) AS tenants_total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS tenants_pending,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS tenants_approved
            ")
            ->first();

        $bookingStats = Booking::query()
            ->selectRaw("
                SUM(CASE WHEN DATE(created_at) = ? THEN 1 ELSE 0 END) AS bookings_today,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS bookings_pending,
                SUM(CASE WHEN status IN ({$acceptedPlaceholders}) THEN 1 ELSE 0 END) AS bookings_confirmed,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS bookings_cancelled
            ", array_merge([$today], $accepted))
            ->first();

        return response()->json([
            'success' => true,
            'data' => [
                'customers_total' => (int) $customersTotal,
                'tenants_total' => (int) ($tenantStats->tenants_total ?? 0),
                'tenants_pending' => (int) ($tenantStats->tenants_pending ?? 0),
                'tenants_approved' => (int) ($tenantStats->tenants_approved ?? 0),
                'bookings_today' => (int) ($bookingStats->bookings_today ?? 0),
                'bookings_pending' => (int) ($bookingStats->bookings_pending ?? 0),
                'bookings_confirmed' => (int) ($bookingStats->bookings_confirmed ?? 0),
                'bookings_cancelled' => (int) ($bookingStats->bookings_cancelled ?? 0),
            ],
        ]);
    }
}
