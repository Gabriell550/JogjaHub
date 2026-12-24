# ERD - Sistem Direktori & Booking Layanan Multi-Tenant (JogjaHub)

```mermaid
erDiagram
    USERS ||--o{ TENANT_PROFILES : "has"
    USERS ||--o{ BOOKINGS : "makes"
    USERS ||--o{ BOOKINGS : "resolves"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ CONVERSATIONS : "starts_as_customer"
    USERS ||--o{ CONVERSATIONS : "receives_as_tenant"
    USERS ||--o{ MESSAGES : "sends"

    CATEGORIES ||--o{ SUBCATEGORIES : "has"
    CATEGORIES ||--o{ TENANT_CATEGORIES : "classifies"

    TENANT_PROFILES ||--o{ TENANT_CATEGORIES : "registers"
    TENANT_PROFILES ||--o{ SERVICES : "offers"

    SUBCATEGORIES ||--o{ SERVICES : "contains"

    SERVICES ||--o{ TIME_SLOTS : "has"
    SERVICES ||--o{ BOOKINGS : "booked_for"

    TIME_SLOTS ||--o{ BOOKINGS : "reserved_in"
    TIME_SLOTS ||--o{ BOOKING_SLOTS : "linked_in"

    BOOKINGS ||--o{ BOOKING_SLOTS : "reserves"
    BOOKINGS ||--o| PAYMENTS : "paid_via"
    BOOKINGS ||--o| REVIEWS : "gets"

    CONVERSATIONS ||--o{ MESSAGES : "contains"

    USERS {
        bigint id PK
        string name
        string email UK
        string phone
        string avatar_url
        timestamp email_verified_at
        string password
        string role
        string remember_token
        timestamp created_at
        timestamp updated_at
    }

    CATEGORIES {
        bigint id PK
        string name
        timestamp created_at
        timestamp updated_at
    }

    SUBCATEGORIES {
        bigint id PK
        bigint category_id FK
        string name
        boolean requires_time_slot
        timestamp created_at
        timestamp updated_at
    }

    TENANT_PROFILES {
        bigint id PK
        uuid uuid UK
        bigint user_id FK
        string business_name
        text description
        jsonb address
        decimal latitude
        decimal longitude
        text maps_embed_url
        string whatsapp_number
        string status
        text rejection_reason
        string ktp_url
        string nib_url
        string portfolio_url
        string logo_url
        text demo_payout_destination
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    TENANT_CATEGORIES {
        bigint id PK
        bigint tenant_profile_id FK
        bigint category_id FK
        timestamp created_at
        timestamp updated_at
    }

    SERVICES {
        bigint id PK
        bigint tenant_id FK
        bigint subcategory_id FK
        string name
        text description
        decimal price
        enum price_type
        jsonb photos
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    TIME_SLOTS {
        bigint id PK
        bigint service_id FK
        date slot_date
        time start_time
        time end_time
        int quota
        int booked_count
        timestamp created_at
        timestamp updated_at
    }

    BOOKINGS {
        bigint id PK
        uuid uuid UK
        bigint customer_id FK
        bigint service_id FK
        bigint slot_id FK
        string status
        string payment_method
        string payment_proof_url
        jsonb details
        string demo_checkout_key
        timestamp tenant_viewed_at
        timestamp fulfilled_at
        timestamp completed_at
        timestamp issue_reported_at
        text completion_issue
        timestamp completion_reminded_at
        timestamp issue_resolved_at
        bigint issue_resolved_by FK
        text issue_resolution
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    BOOKING_SLOTS {
        bigint id PK
        bigint booking_id FK
        bigint time_slot_id FK
        timestamp created_at
        timestamp updated_at
    }

    PAYMENTS {
        bigint id PK
        bigint booking_id FK
        bigint amount
        bigint platform_fee
        bigint net_amount
        string currency
        string status
        string payment_method
        string payment_channel
        text payment_url
        string payment_proof_url
        timestamp paid_at
        timestamp expires_at
        string fund_status
        string payout_destination
        timestamp payout_due_at
        timestamp payout_completed_at
        timestamp created_at
        timestamp updated_at
    }

    REVIEWS {
        bigint id PK
        bigint booking_id FK
        bigint customer_id FK
        tinyint rating
        text comment
        timestamp created_at
        timestamp updated_at
    }

    CONVERSATIONS {
        bigint id PK
        bigint customer_id FK
        bigint tenant_id FK
        timestamp created_at
        timestamp updated_at
    }

    MESSAGES {
        bigint id PK
        bigint conversation_id FK
        bigint sender_id FK
        text body
        timestamp read_at
        timestamp created_at
        timestamp updated_at
    }
```

## Catatan Struktur

- **Domain sistem**: Direktori & booking layanan multi-tenant (marketplace jasa) dengan fitur kategori/subkategori, penjadwalan slot, pemesanan multi-slot, pembayaran & escrow, ulasan, serta chat customer–tenant.
- **TENANT_CATEGORIES**: Tabel junction (many-to-many) antara `TENANT_PROFILES` dan `CATEGORIES`.
- **TIME_SLOTS & BOOKING_SLOTS**: `TIME_SLOTS` menyimpan kuota (`quota`) dan jumlah terpesan (`booked_count`). `BOOKING_SLOTS` menjadi tabel pivot (many-to-many) antara `BOOKINGS` dan `TIME_SLOTS` untuk mendukung multi-slot booking (misalnya hotel beberapa malam), sementara `bookings.slot_id` tetap dipertahankan untuk backward compatibility.
- **PAYMENTS**: Relasi 1:1 dengan `BOOKINGS` (`booking_id` unique) untuk transaksi pembayaran & escrow (tanpa gateway Xendit — kolom `xendit_*` di migrasi awal tidak digunakan), mencakup bukti pembayaran, perhitungan `platform_fee`/`net_amount`, serta pelacakan status dana/payout (`fund_status`, `payout_destination`, `payout_due_at`, `payout_completed_at`).
- **CONVERSATIONS & MESSAGES**: Fitur chat langsung antara customer dan tenant; `conversations` unik per pasangan `(customer_id, tenant_id)`, dan `messages` menyimpan isi teks serta status baca (`read_at`).
- **REVIEWS**: Relasi 1:1 dengan `BOOKINGS` (`booking_id` unique) yang ditulis oleh customer setelah layanan selesai.
- **Tabel infrastruktur Laravel**: `personal_access_tokens`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `password_reset_tokens`, dan `sessions` tidak dimasukkan agar diagram tetap fokus pada domain bisnis.
