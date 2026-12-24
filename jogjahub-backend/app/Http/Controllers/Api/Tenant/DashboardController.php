<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\Service;
use App\Services\DemoEscrowService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class DashboardController
{
    public function __invoke(Request $request, DemoEscrowService $escrow)
    {
        $services = Service::where('tenant_id', $request->user()->tenantProfile->id);
        $orders = Booking::whereIn('service_id', (clone $services)->select('id'));
        $statsOnly = $request->boolean('stats');
        if (!$statsOnly) {
            $escrow->reconcile(clone $orders);
        }

        $payments = (clone $orders)->join('payments', 'payments.booking_id', '=', 'bookings.id');
        $series = $this->series($orders, $payments);
        $counts = (clone $orders)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $data = ['series' => $series, 'counts' => $counts];
        if ($statsOnly) {
            return response()->json($data);
        }

        $funds = $payments->selectRaw("
            SUM(CASE WHEN fund_status = 'simulated' THEN COALESCE(net_amount, amount) ELSE 0 END) AS disbursed,
            SUM(CASE WHEN fund_status IN ('held', 'processing') THEN COALESCE(net_amount, amount) ELSE 0 END) AS held,
            SUM(CASE WHEN bookings.status = 'completed' AND fund_status = 'held'
                AND (issue_reported_at IS NULL OR issue_resolved_at IS NOT NULL) THEN 1 ELSE 0 END) AS waiting
        ")->first();

        $recent = (clone $orders)->with(['customer:id,name', 'service:id,name,photos', 'payment', 'slot'])
            ->latest()->orderByDesc('id')->limit(4);
        $groups = $request->boolean('mobile')
            ? [['pending', 'confirmed', 'cancelled'], ['awaiting_completion_confirmation', 'completed']]
            : [['pending', 'confirmed', 'awaiting_completion_confirmation']];
        $rows = collect($groups)->flatMap(fn ($statuses) => (clone $recent)->whereIn('status', $statuses)->get());

        return response()->json($data + [
            'recent' => BookingResource::collection($rows),
            'services' => $services->count(),
            'activeServices' => $services->where('is_active', true)->count(),
            'earnings' => [
                'disbursedTotal' => (int) $funds->disbursed,
                'heldTotal' => (int) $funds->held,
                'waitingDestinationCount' => (int) $funds->waiting,
            ],
        ]);
    }

    private function series(Builder $orders, Builder $payments): array
    {
        // One set of WIB boundaries covers all four charts and their comparison periods.
        $today = CarbonImmutable::today('Asia/Jakarta');
        $year = $today->startOfYear();
        $month = $today->startOfMonth();
        $week = $today->startOfWeek(CarbonImmutable::MONDAY);
        $cuts = [$year->subYear(), $month->subMonth(), $week->subWeek(), $today->subDay()];
        foreach (range(0, 12) as $i) $cuts[] = $year->addMonths($i);
        foreach (range(0, 7) as $i) $cuts[] = $week->addDays($i);
        foreach ([7, 14, 21] as $i) $cuts[] = $month->addDays($i);
        foreach ([6, 12, 18, 24] as $i) $cuts[] = $today->addHours($i);
        $cuts = collect($cuts)->unique(fn ($d) => $d->timestamp)->sort()->values()
            ->map(fn ($d) => $d->setTimezone(config('app.timezone')));

        $series = [];
        foreach (['bookings.created_at', 'COALESCE(payments.paid_at, bookings.created_at)'] as $paid => $date) {
            $query = $paid ? (clone $payments)->where('payments.status', 'paid') : clone $orders;
            $case = 'CASE ';
            foreach ($cuts->skip(1) as $index => $cut) {
                $case .= "WHEN $date < ? THEN ".($index - 1).' ';
            }
            $rows = $query->whereRaw("$date >= ? AND $date < ?", [$cuts->first(), $cuts->last()])
                ->selectRaw($case.'END AS bucket, count(*) AS total'.($paid ? ', SUM(amount) AS revenue' : ''),
                    $cuts->skip(1)->values()->all())->groupBy('bucket')->get();
            foreach ($rows as $row) {
                $series[$row->bucket] ??= ['at' => $cuts[$row->bucket], 'orders' => 0, 'paid' => 0, 'revenue' => 0];
                $series[$row->bucket][$paid ? 'paid' : 'orders'] = (int) $row->total;
                if ($paid) $series[$row->bucket]['revenue'] = (int) $row->revenue;
            }
        }

        return array_values($series);
    }
}
