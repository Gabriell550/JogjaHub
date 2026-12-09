<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\TenantProfile;
use App\Models\User;
use App\Events\MessageSent;
use Illuminate\Http\Request;

/**
 * Controller chat untuk Customer.
 *
 * Endpoint:
 *   GET  /customer/conversations                   → daftar inbox
 *   POST /customer/conversations                   → mulai conversation baru (atau lanjut yang ada)
 *   GET  /customer/conversations/{id}/messages     → load pesan (paginasi)
 *   POST /customer/conversations/{id}/messages     → kirim pesan
 *   PATCH /customer/conversations/{id}/read        → tandai semua pesan sebagai sudah dibaca
 */
class ConversationController extends Controller
{
    /**
     * Daftar semua conversation milik customer yang sedang login.
     * Diurutkan berdasarkan pesan terbaru (updated_at desc).
     */
    public function index(Request $request)
    {
        $conversations = $request->user()
            ->conversationsAsCustomer()
            ->with(['customer', 'tenant.tenantProfile.categories', 'latestMessage'])
            ->withCount([
                'messages as unread_count' => fn ($query) => $query
                    ->where('sender_id', '!=', $request->user()->id)
                    ->whereNull('read_at'),
            ])
            ->latest('updated_at')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => ConversationResource::collection($conversations),
        ]);
    }

    /**
     * Mulai conversation baru dengan tenant, atau kembalikan yang sudah ada.
     * Menggunakan firstOrCreate agar tidak duplikat thread.
     *
     * Body: { "tenant_id": 5 }
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'tenant_id' => 'required_without:tenant_uuid|prohibits:tenant_uuid|integer|exists:users,id',
            'tenant_uuid' => 'required_without:tenant_id|uuid',
        ]);

        // Pastikan tenant_id benar-benar user dengan role tenant
        $tenantId = $validated['tenant_id'] ?? TenantProfile::where('uuid', $validated['tenant_uuid'])->firstOrFail()->user_id;
        $tenant = User::where('id', $tenantId)
            ->where('role', 'tenant')
            ->firstOrFail();

        // Cegah customer chat dengan dirinya sendiri
        if ($tenant->id === $request->user()->id) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak dapat membuka percakapan dengan diri sendiri.',
            ], 422);
        }

        // Pastikan tenant sudah approved — tenant pending/rejected tidak bisa dihubungi.
        // Ini mencegah customer chat ke tenant yang belum terverifikasi admin.
        $tenantProfile = $tenant->tenantProfile;
        if (!$tenantProfile || $tenantProfile->status !== 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Tenant tidak tersedia untuk dihubungi.',
            ], 422);
        }

        // Buat conversation baru atau ambil yang sudah ada
        $conversation = Conversation::firstOrCreate([
            'customer_id' => $request->user()->id,
            'tenant_id'   => $tenant->id,
        ]);

        // Tandai updated_at di tabel conversations agar inbox terurut
        $conversation->touch();

        return response()->json([
            'success' => true,
            'data'    => new ConversationResource(
                $conversation->load(['customer', 'tenant.tenantProfile', 'latestMessage'])
            ),
        ], 201);
    }

    /**
     * Load semua pesan dalam conversation (paginasi 30 pesan per halaman).
     * Hanya conversation milik customer yang login yang boleh diakses.
     */
    public function messages(Request $request, Conversation $conversation)
    {
        // Pastikan conversation ini milik customer yang sedang login
        $this->authorizeConversation($request->user(), $conversation);

        $messages = $conversation->messages()
            ->reorder('id', 'desc')
            ->paginate(30);

        return response()->json([
            'success' => true,
            'data'    => MessageResource::collection($messages),
            'last_page' => $messages->lastPage(),
        ]);
    }

    /**
     * Kirim pesan baru ke dalam conversation.
     * Setelah simpan ke DB, broadcast event real-time ke penerima.
     *
     * Body: { "body": "Halo, apakah kamar tersedia?" }
     */
    public function sendMessage(Request $request, Conversation $conversation)
    {
        $this->authorizeConversation($request->user(), $conversation);

        $validated = $request->validate([
            'body' => 'required|string|max:2000',
        ]);

        $message = $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body'      => $validated['body'],
        ]);

        // Update updated_at conversation agar muncul di urutan teratas inbox
        $conversation->touch();

        // Broadcast pesan ke channel real-time (Laravel Reverb)
        // Penerima yang subscribe ke channel ini akan langsung menerima pesan
        broadcast(new MessageSent($message))->toOthers();

        return response()->json([
            'success' => true,
            'data'    => new MessageResource($message),
        ], 201);
    }

    /**
     * Tandai semua pesan dari lawan bicara sebagai sudah dibaca.
     * Dipanggil ketika customer membuka halaman chat.
     */
    public function markAsRead(Request $request, Conversation $conversation)
    {
        $this->authorizeConversation($request->user(), $conversation);

        // Hanya tandai pesan dari tenant (bukan dari customer sendiri)
        $conversation->messages()
            ->where('sender_id', '!=', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'success' => true,
            'message' => 'Pesan telah ditandai sebagai sudah dibaca.',
        ]);
    }

    /**
     * Cek apakah conversation ini boleh diakses oleh user yang login.
     * Customer hanya boleh akses conversation miliknya sendiri.
     */
    private function authorizeConversation(User $user, Conversation $conversation): void
    {
        if ($conversation->customer_id !== $user->id) {
            abort(403, 'Akses ditolak.');
        }
    }
}
