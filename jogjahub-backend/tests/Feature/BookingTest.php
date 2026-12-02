<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\Service;
use App\Models\Subcategory;
use App\Models\TenantProfile;
use App\Models\TimeSlot;
use App\Models\User;
use App\Services\XenditService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;
use Tests\Traits\MocksXendit;

class BookingTest extends TestCase
{
    use RefreshDatabase, MocksXendit;

    protected function setUp(): void
    {
        parent::setUp();
        // Mock Xendit supaya tidak hit API sungguhan
        $this->mockXendit();
        // Fake queue: job ReleaseExpiredBookingJob tidak langsung jalan di test.
        // Di production job ini dijadwal 1 jam ke depan (delay).
        // Di test dengan driver 'sync', delay diabaikan dan job jalan instan → booking
        // langsung cancelled sebelum assertion selesai. Queue::fake() mencegah itu.
        Queue::fake();
    }

    // ─── Create Booking ───────────────────────────────────────────────────────

    /**
     * @skip Test ini untuk flow WhatsApp booking (config booking.checkout = whatsapp)
     * yang sudah tidak dipakai sejak beralih ke transfer manual.
     * Dipertahankan sebagai referensi jika flow ini diaktifkan kembali.
     */
    public function skip_test_whatsapp_booking_is_visible_to_tenant_without_creating_an_invoice(): void
    {
        config(['booking.checkout' => 'whatsapp']);
        $customer = User::factory()->customer()->create();
        $tenant = TenantProfile::factory()->approved()->create(['whatsapp_number' => '0812-3456-7890']);
        $service = Service::factory()->create(['tenant_id' => $tenant->id]);
        $this->mock(XenditService::class, fn ($mock) => $mock->shouldNotReceive('createInvoice'));

        $response = $this->actingAs($customer)->postJson('/api/v1/customer/bookings', [
            'service_id' => $service->id,
            'details' => ['whatsapp_number' => '1234567890'],
        ])->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('payment_url', null)
            ->assertJsonPath('expires_at', null);

        $url = $response->json('data.whatsapp_url');
        $this->assertStringStartsWith('https://wa.me/6281234567890?text=', $url);
        $this->assertStringContainsString('JH-', rawurldecode($url));
        Queue::assertNothingPushed();

        $this->getJson('/api/v1/customer/bookings')
            ->assertOk()
            ->assertJsonPath('data.0.whatsapp_url', $url);
        $this->actingAs($tenant->user)->getJson('/api/v1/tenant/bookings')
            ->assertOk()
            ->assertJsonPath('data.0.uuid', $response->json('data.uuid'));
    }

    public function test_opening_order_detail_records_first_tenant_view(): void
    {
        $tenant = TenantProfile::factory()->approved()->create();
        $service = Service::factory()->create(['tenant_id' => $tenant->id]);
        $order = Booking::factory()->pending()->create(['service_id' => $service->id]);
        $list = '/api/v1/tenant/bookings';
        $this->actingAs($tenant->user)->getJson($list)->assertOk()->assertJsonPath('data.0.tenant_viewed_at', null);
        $viewed = $this->getJson("$list/$order->uuid")->assertOk()->json('data.tenant_viewed_at');
        $this->assertNotNull($viewed);
        $this->travel(2)->minutes();
        $this->getJson("$list/$order->uuid")->assertOk()->assertJsonPath('data.tenant_viewed_at', $viewed);
        $this->getJson($list)->assertOk()->assertJsonPath('data.0.tenant_viewed_at', $viewed);
    }

    public function test_customer_bisa_buat_booking()
    {
        $customer = User::factory()->customer()->create();
        $tenant   = TenantProfile::factory()->approved()->create();
        $service  = Service::factory()->create(['tenant_id' => $tenant->id]);

        $response = $this->actingAs($customer)
            ->postJson('/api/v1/customer/bookings', [
                'service_id' => $service->id,
            ]);

        $response->assertStatus(201)
                 ->assertJsonPath('success', true)
                 ->assertJsonPath('data.status', 'pending')
                 ->assertJsonStructure([
                     'data', 'expires_at',
                 ]);

        $this->assertDatabaseHas('bookings', [
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
            'status'      => 'pending',
        ]);

        // Payment record harus ikut dibuat
        $this->assertDatabaseHas('payments', [
            'amount'  => (int) $service->price,
            'status'  => 'pending',
            'currency'=> 'IDR',
        ]);
    }

    public function test_booking_dengan_slot_menambah_booked_count()
    {
        $customer    = User::factory()->customer()->create();
        $tenant      = TenantProfile::factory()->approved()->create();
        $subcategory = Subcategory::factory()->requiresSlot()->create();
        $service     = Service::factory()->create(['tenant_id' => $tenant->id, 'subcategory_id' => $subcategory->id]);
        $slot        = TimeSlot::factory()->create(['service_id' => $service->id, 'quota' => 5, 'booked_count' => 0]);

        $this->actingAs($customer)
            ->postJson('/api/v1/customer/bookings', [
                'service_id' => $service->id,
                'slot_id'    => $slot->id,
            ]);

        $this->assertDatabaseHas('time_slots', [
            'id'           => $slot->id,
            'booked_count' => 1,  // ← harus bertambah saat booking dibuat
        ]);
    }

    /**
     * @skip Test ini untuk flow Xendit — jika Xendit gagal, slot harus dilepas.
     * Tidak relevan saat ini karena Xendit tidak dipakai (transfer manual).
     * Dipertahankan sebagai referensi jika Xendit diaktifkan kembali.
     */
    public function skip_test_invoice_failure_releases_reserved_slot(): void
    {
        $customer = User::factory()->customer()->create();
        $tenant = TenantProfile::factory()->approved()->create();
        $subcategory = Subcategory::factory()->requiresSlot()->create();
        $service = Service::factory()->create(['tenant_id' => $tenant->id, 'subcategory_id' => $subcategory->id]);
        $slot = TimeSlot::factory()->create(['service_id' => $service->id, 'quota' => 1, 'booked_count' => 0]);

        $this->mock(XenditService::class, function ($mock) {
            $mock->shouldReceive('createInvoice')->once()->andThrow(new \RuntimeException('Invoice unavailable'));
        });

        $this->actingAs($customer)->postJson('/api/v1/customer/bookings', [
            'service_id' => $service->id,
            'slot_id' => $slot->id,
        ])->assertServerError();

        $this->assertSame(0, $slot->fresh()->booked_count);
        $this->assertDatabaseHas('bookings', ['status' => 'cancelled', 'slot_id' => $slot->id]);
        $this->assertDatabaseHas('payments', ['status' => 'failed']);
    }

    public function test_booking_gagal_jika_slot_penuh()
    {
        $customer    = User::factory()->customer()->create();
        $tenant      = TenantProfile::factory()->approved()->create();
        $subcategory = Subcategory::factory()->requiresSlot()->create();
        $service     = Service::factory()->create(['tenant_id' => $tenant->id, 'subcategory_id' => $subcategory->id]);
        $slot        = TimeSlot::factory()->full()->create(['service_id' => $service->id]);

        $response = $this->actingAs($customer)
            ->postJson('/api/v1/customer/bookings', [
                'service_id' => $service->id,
                'slot_id'    => $slot->id,
            ]);

        $response->assertStatus(422);
    }

    public function test_booking_gagal_tanpa_auth()
    {
        $service = Service::factory()->create();

        $response = $this->postJson('/api/v1/customer/bookings', [
            'service_id' => $service->id,
        ]);

        $response->assertStatus(401);
    }

    public function test_tenant_tidak_bisa_buat_booking()
    {
        $tenantUser = User::factory()->tenant()->create();
        $service    = Service::factory()->create();

        $response = $this->actingAs($tenantUser)
            ->postJson('/api/v1/customer/bookings', [
                'service_id' => $service->id,
            ]);

        $response->assertStatus(403);
    }

    // ─── Cancel Booking ───────────────────────────────────────────────────────

    public function test_cancel_booking_mengembalikan_kuota_slot()
    {
        $customer = User::factory()->customer()->create();
        $tenant   = TenantProfile::factory()->approved()->create();
        $service  = Service::factory()->create(['tenant_id' => $tenant->id]);
        $slot     = TimeSlot::factory()->create(['service_id' => $service->id, 'quota' => 5, 'booked_count' => 1]);
        $booking  = Booking::factory()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
            'slot_id'     => $slot->id,
            'status'      => 'pending',
        ]);

        $this->actingAs($customer)
            ->postJson("/api/v1/customer/bookings/{$booking->uuid}/cancel");

        $this->assertDatabaseHas('time_slots', [
            'id'           => $slot->id,
            'booked_count' => 0,  // ← harus kembali ke 0
        ]);

        $this->assertDatabaseHas('bookings', [
            'id'     => $booking->id,
            'status' => 'cancelled',
        ]);
    }

    public function test_customer_tidak_bisa_cancel_booking_orang_lain()
    {
        $customer1 = User::factory()->customer()->create();
        $customer2 = User::factory()->customer()->create();
        $service   = Service::factory()->create();
        $booking   = Booking::factory()->create([
            'customer_id' => $customer1->id,
            'service_id'  => $service->id,
            'status'      => 'pending',
        ]);

        $response = $this->actingAs($customer2)
            ->postJson("/api/v1/customer/bookings/{$booking->uuid}/cancel");

        $response->assertStatus(403);
    }

    // ─── Xendit Webhook ───────────────────────────────────────────────────────

    public function test_webhook_xendit_paid_mengkonfirmasi_booking()
    {
        $customer = User::factory()->customer()->create();
        $tenant   = TenantProfile::factory()->approved()->create();
        $service  = Service::factory()->create(['tenant_id' => $tenant->id]);
        $booking  = Booking::factory()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
            'status'      => 'pending',
        ]);
        $payment = Payment::factory()->create([
            'booking_id'         => $booking->id,
            'xendit_external_id' => 'jogjahub-' . $booking->uuid,
            'status'             => 'pending',
            'amount'             => 100000,
        ]);

        $this->postJson('/api/v1/webhook/xendit', [
            'id'             => 'inv_fake_123',
            'external_id'    => 'jogjahub-' . $booking->uuid,
            'status'         => 'PAID',
            'payment_method' => 'VIRTUAL_ACCOUNT',
            'payment_channel'=> 'BCA',
            'paid_at'        => now()->toIso8601String(),
            'amount'         => 100000,
        ], ['x-callback-token' => config('xendit.webhook_token')]);

        $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'confirmed']);
        $this->assertDatabaseHas('payments', ['id' => $payment->id, 'status' => 'paid']);
    }

    public function test_webhook_xendit_expired_membatalkan_booking_dan_melepas_slot()
    {
        $customer    = User::factory()->customer()->create();
        $tenant      = TenantProfile::factory()->approved()->create();
        $subcategory = Subcategory::factory()->requiresSlot()->create();
        $service     = Service::factory()->create(['tenant_id' => $tenant->id, 'subcategory_id' => $subcategory->id]);
        $slot        = TimeSlot::factory()->create(['service_id' => $service->id, 'quota' => 5, 'booked_count' => 1]);
        $booking     = Booking::factory()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
            'slot_id'     => $slot->id,
            'status'      => 'pending',
        ]);
        Payment::factory()->create([
            'booking_id'         => $booking->id,
            'xendit_external_id' => 'jogjahub-' . $booking->uuid,
            'status'             => 'pending',
            'amount'             => 100000,
        ]);

        $this->postJson('/api/v1/webhook/xendit', [
            'id'          => 'inv_fake_456',
            'external_id' => 'jogjahub-' . $booking->uuid,
            'status'      => 'EXPIRED',
        ], ['x-callback-token' => config('xendit.webhook_token')]);

        $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'cancelled']);
        $this->assertDatabaseHas('time_slots', ['id' => $slot->id, 'booked_count' => 0]);
    }

    // ─── Tenant Update Status ─────────────────────────────────────────────────

    public function test_tenant_bisa_konfirmasi_booking()
    {
        $tenantUser = User::factory()->tenant()->create();
        $tenant     = TenantProfile::factory()->approved()->create(['user_id' => $tenantUser->id]);
        $service    = Service::factory()->create(['tenant_id' => $tenant->id]);
        $customer   = User::factory()->customer()->create();
        $booking    = Booking::factory()->pending()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
        ]);

        $response = $this->actingAs($tenantUser)
            ->patchJson("/api/v1/tenant/bookings/{$booking->uuid}/status", [
                'status' => 'confirmed',
            ]);

        $response->assertStatus(200)
                 ->assertJsonPath('data.status', 'confirmed');
    }

    public function test_tenant_tidak_bisa_ubah_status_booking_tenant_lain()
    {
        $tenantUser1 = User::factory()->tenant()->create();
        $tenantUser2 = User::factory()->tenant()->create();

        TenantProfile::factory()->approved()->create(['user_id' => $tenantUser1->id]);

        $tenant2  = TenantProfile::factory()->approved()->create(['user_id' => $tenantUser2->id]);
        $service  = Service::factory()->create(['tenant_id' => $tenant2->id]);
        $customer = User::factory()->customer()->create();
        $booking  = Booking::factory()->pending()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
        ]);

        $response = $this->actingAs($tenantUser1)
            ->patchJson("/api/v1/tenant/bookings/{$booking->uuid}/status", [
                'status' => 'confirmed',
            ]);

        $response->assertStatus(403);
    }

    // ─── List Booking ─────────────────────────────────────────────────────────

    public function test_customer_hanya_lihat_bookingnya_sendiri()
    {
        $customer1 = User::factory()->customer()->create();
        $customer2 = User::factory()->customer()->create();
        $service   = Service::factory()->create();

        Booking::factory()->count(3)->create(['customer_id' => $customer1->id, 'service_id' => $service->id]);
        Booking::factory()->count(2)->create(['customer_id' => $customer2->id, 'service_id' => $service->id]);

        $response = $this->actingAs($customer1)
            ->getJson('/api/v1/customer/bookings');

        $response->assertStatus(200);

        $total = $response->json('meta.total')
                 ?? count($response->json('data') ?? []);

        $this->assertEquals(3, $total);
    }

    // ─── BookingResource Structure ────────────────────────────────────────────

    /**
     * Verifikasi struktur response BookingResource (Step 3):
     * - Tidak ada payment_method / payment_proof_url (deprecated)
     * - Ada total_amount dari relasi payment
     * - Ada check_in_date / check_out_date / nights (null untuk single-slot)
     * - Ada relasi slots (array, kosong untuk single-slot yang tidak pakai pivot)
     */
    public function test_booking_resource_memiliki_struktur_yang_benar()
    {
        $customer = User::factory()->customer()->create();
        $tenant   = TenantProfile::factory()->approved()->create();
        $service  = Service::factory()->create(['tenant_id' => $tenant->id]);
        $booking  = Booking::factory()->pending()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
        ]);
        Payment::factory()->create([
            'booking_id' => $booking->id,
            'amount'     => 150000,
            'status'     => 'pending',
        ]);

        $response = $this->actingAs($customer)
            ->getJson("/api/v1/customer/bookings/{$booking->uuid}");

        $response->assertStatus(200)
                 // Struktur wajib ada
                 ->assertJsonStructure([
                     'data' => [
                         'uuid', 'status', 'created_at',
                         'total_amount',
                         'check_in_date', 'check_out_date', 'nights',
                         'service', 'slot', 'slots', 'payment',
                     ],
                 ])
                 // payment_method & payment_proof_url TIDAK boleh ada lagi (deprecated)
                 ->assertJsonMissingPath('data.payment_method')
                 ->assertJsonMissingPath('data.payment_proof_url')
                 // total_amount harus sesuai dengan amount di payment
                 ->assertJsonPath('data.total_amount', 150000)
                 // single-slot: check_in_date null
                 ->assertJsonPath('data.check_in_date', null)
                 ->assertJsonPath('data.check_out_date', null)
                 ->assertJsonPath('data.nights', null);
    }

    /**
     * Verifikasi ServiceResource menyertakan price_type dan price_type_label.
     */
    public function test_service_resource_memiliki_price_type()
    {
        $customer = User::factory()->customer()->create();
        $tenant   = TenantProfile::factory()->approved()->create();
        $service  = Service::factory()->create([
            'tenant_id'  => $tenant->id,
            'price_type' => 'per_session',
        ]);
        $booking = Booking::factory()->pending()->create([
            'customer_id' => $customer->id,
            'service_id'  => $service->id,
        ]);
        Payment::factory()->create(['booking_id' => $booking->id]);

        $response = $this->actingAs($customer)
            ->getJson("/api/v1/customer/bookings/{$booking->uuid}");

        $response->assertStatus(200)
                 ->assertJsonPath('data.service.price_type', 'per_session')
                 ->assertJsonPath('data.service.price_type_label', 'Per Sesi');
    }
}
