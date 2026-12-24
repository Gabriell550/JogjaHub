<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

/*
|--------------------------------------------------------------------------
| API Routes — JogjaHub
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // ===== Xendit Webhook (PUBLIC — dipanggil oleh Xendit, bukan user) =====
    // Tidak pakai auth:sanctum, tapi diverifikasi dengan x-callback-token header.
    Route::post('/webhook/xendit', [\App\Http\Controllers\Api\XenditWebhookController::class, 'handle']);

    // ===== Public (belum login) =====
    Route::middleware('throttle:5,1')->group(function () {
        Route::post('/auth/register/customer', [\App\Http\Controllers\Api\Customer\AuthController::class, 'register']);
        Route::post('/auth/register/tenant', [\App\Http\Controllers\Api\Tenant\AuthController::class, 'register']);
    });

    Route::middleware('throttle:5,1')->group(function () {
        Route::post('/auth/login', [\App\Http\Controllers\Api\AuthController::class, 'login']);
    });


    Route::get('/categories', [\App\Http\Controllers\Api\Customer\CategoryController::class, 'index']);
    Route::get('/tenants/map', [\App\Http\Controllers\Api\Customer\TenantController::class, 'map']);
    Route::get('/tenants', [\App\Http\Controllers\Api\Customer\TenantController::class, 'index']);
    Route::get('/services', [\App\Http\Controllers\Api\Customer\ServiceController::class, 'index']);
    Route::get('/service-photos/{filename}', function (string $filename) {
        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = Storage::disk('public');
        $path = 'services/' . $filename;
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, null, [
            'Cache-Control' => 'public, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    })->where('filename', '[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)');
    // Gambar QRIS JogjaHub bersama untuk Web & Mobile (taruh di storage/app/public/payment/qris-jogjahub.{png,jpg,jpeg,webp})
    Route::get('/payment/qris', function () {
        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = Storage::disk('public');
        foreach (['png', 'jpg', 'jpeg', 'webp'] as $ext) {
            $path = "payment/qris-jogjahub.{$ext}";
            if ($disk->exists($path)) {
                return $disk->response($path, null, [
                    'Cache-Control' => 'no-cache, must-revalidate',
                    'X-Content-Type-Options' => 'nosniff',
                ]);
            }
        }
        abort(404, 'Gambar QRIS JogjaHub belum tersedia.');
    });
    Route::get('/services/{service}', [\App\Http\Controllers\Api\Customer\ServiceController::class, 'show']);
    Route::get('/services/{service}/slots', [\App\Http\Controllers\Api\Customer\ServiceController::class, 'slots']);
    Route::get('services/{service}/reviews', [\App\Http\Controllers\Api\Customer\ServiceController::class, 'reviews']);
    Route::get('tenants/{tenant}', [\App\Http\Controllers\Api\Customer\TenantController::class, 'show']);

    // ===== Authenticated, semua role (logout dipisah, bukan punya 1 role spesifik) =====
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [\App\Http\Controllers\Api\AuthController::class, 'logout']);
    });

    // ===== Customer =====
    Route::middleware(['auth:sanctum', 'role:customer'])->prefix('customer')->group(function () {
        Route::post('bookings/{booking}/confirm-completion', [\App\Http\Controllers\Api\BookingCompletionController::class, 'confirm']);
        Route::post('bookings/{booking}/completion-issue', [\App\Http\Controllers\Api\BookingCompletionController::class, 'report']);
        // Profil customer: lihat dan update (termasuk upload avatar)
        Route::get('profile', [\App\Http\Controllers\Api\Customer\ProfileController::class, 'show']);
        Route::post('profile', [\App\Http\Controllers\Api\Customer\ProfileController::class, 'update']);

        // BookingController: index (daftar), store (buat), show (detail) — update & destroy tidak diimplementasikan
        Route::apiResource('bookings', \App\Http\Controllers\Api\Customer\BookingController::class)
            ->only(['index', 'store', 'show']);
        Route::post('bookings/{booking}/cancel', [\App\Http\Controllers\Api\Customer\BookingController::class, 'cancel']);
        Route::post('bookings/{booking}/review', [\App\Http\Controllers\Api\Customer\ReviewController::class, 'store']);
        // Upload bukti transfer manual — customer upload foto setelah transfer ke rekening tenant
        Route::post('bookings/{booking}/payment-proof', [\App\Http\Controllers\Api\Customer\BookingController::class, 'uploadPaymentProof']);

        // Chat — conversation customer dengan tenant
        Route::get('conversations', [\App\Http\Controllers\Api\Customer\ConversationController::class, 'index']);
        Route::post('conversations', [\App\Http\Controllers\Api\Customer\ConversationController::class, 'store']);
        Route::get('conversations/{conversation}/messages', [\App\Http\Controllers\Api\Customer\ConversationController::class, 'messages']);
        Route::post('conversations/{conversation}/messages', [\App\Http\Controllers\Api\Customer\ConversationController::class, 'sendMessage']);
        Route::patch('conversations/{conversation}/read', [\App\Http\Controllers\Api\Customer\ConversationController::class, 'markAsRead']);
    });

    // ===== Tenant =====
    Route::middleware(['auth:sanctum', 'role:tenant'])->prefix('tenant')->group(function () {
        // Profil tetap boleh diakses meskipun status masih pending/rejected (untuk melengkapi/revisi dokumen)
        Route::get('profile', [\App\Http\Controllers\Api\Tenant\ProfileController::class, 'show']);
        Route::put('profile', [\App\Http\Controllers\Api\Tenant\ProfileController::class, 'update']);

        // Pengajuan ulang pendaftaran tenant yang ditolak (issue #59):
        // hanya mengunggah dokumen, data profil lama dipertahankan, status => pending.
        Route::post('profile/resubmit', [\App\Http\Controllers\Api\Tenant\ProfileController::class, 'resubmit']);

        // Operasional layanan, slot, dan booking WAJIB sudah approved
        Route::middleware('tenant.approved')->group(function () {
            Route::get('demo-earnings', [\App\Http\Controllers\Api\Tenant\DemoEarningsController::class, 'index']);
            Route::get('demo-payout-destination', [\App\Http\Controllers\Api\Tenant\DemoEarningsController::class, 'destination']);
            Route::put('demo-payout-destination', [\App\Http\Controllers\Api\Tenant\DemoEarningsController::class, 'saveDestination']);
            // ServiceController: index, store, show, update, destroy (semua diimplementasikan)
            Route::apiResource('services', \App\Http\Controllers\Api\Tenant\ServiceController::class);

            // TimeSlot tidak pakai apiResource karena index membutuhkan parameter {service}
            // dan tidak ada method show/update — didaftarkan eksplisit agar tidak ada route hantu
            Route::get('services/{service}/time-slots', [\App\Http\Controllers\Api\Tenant\TimeSlotController::class, 'index']);
            Route::post('time-slots', [\App\Http\Controllers\Api\Tenant\TimeSlotController::class, 'store']);
            Route::delete('time-slots/{timeSlot}', [\App\Http\Controllers\Api\Tenant\TimeSlotController::class, 'destroy']);

            Route::get('bookings', [\App\Http\Controllers\Api\Tenant\BookingController::class, 'index']);
            Route::get('bookings/{booking}', [\App\Http\Controllers\Api\Tenant\BookingController::class, 'show']);
            Route::patch('bookings/{booking}/status', [\App\Http\Controllers\Api\Tenant\BookingController::class, 'updateStatus']);
            Route::post('bookings/{booking}/mark-fulfilled', [\App\Http\Controllers\Api\BookingCompletionController::class, 'mark']);
        });

        // Chat — inbox percakapan masuk dari customer (tidak butuh tenant.approved)
        Route::get('conversations', [\App\Http\Controllers\Api\Tenant\ConversationController::class, 'index']);
        Route::get('conversations/{conversation}/messages', [\App\Http\Controllers\Api\Tenant\ConversationController::class, 'messages']);
        Route::post('conversations/{conversation}/messages', [\App\Http\Controllers\Api\Tenant\ConversationController::class, 'sendMessage']);
        Route::patch('conversations/{conversation}/read', [\App\Http\Controllers\Api\Tenant\ConversationController::class, 'markAsRead']);
    });

    // ===== Admin =====
    Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
        Route::get('tenants/pending', [\App\Http\Controllers\Api\Admin\TenantController::class, 'pending']);
        // Binding default {tenant} memakai getRouteKeyName() = 'uuid' (identitas publik tenant,
        // konsisten dengan kontrak API publik /tenants/{uuid}). Frontend WAJIB mengirim uuid.
        Route::patch('tenants/{tenant}/approve', [\App\Http\Controllers\Api\Admin\TenantController::class, 'approve']);
        Route::patch('tenants/{tenant}/reject', [\App\Http\Controllers\Api\Admin\TenantController::class, 'reject']);
        Route::get('tenants/{tenant}/documents/{type}', [\App\Http\Controllers\Api\Admin\TenantController::class, 'document'])
            ->whereIn('type', ['ktp', 'nib', 'portfolio']);
        Route::get('bookings', [\App\Http\Controllers\Api\Admin\BookingController::class, 'index']);
        // Konfirmasi pembayaran QRIS/transfer manual oleh admin JogjaHub
        Route::post('bookings/{booking}/confirm-payment', [\App\Http\Controllers\Api\Admin\BookingController::class, 'confirmPayment']);
        Route::get('demo-escrow-cases', [\App\Http\Controllers\Api\Admin\BookingController::class, 'escrowCases']);
        Route::post('bookings/{booking}/resolve-completion-issue', [\App\Http\Controllers\Api\BookingCompletionController::class, 'resolve']);
        Route::post('bookings/{booking}/retry-demo-payout', [\App\Http\Controllers\Api\BookingCompletionController::class, 'retryPayout']);
        Route::get('dashboard/summary', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'summary']);
    });
});
