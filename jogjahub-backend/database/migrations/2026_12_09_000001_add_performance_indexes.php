<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tambah indeks performa untuk PostgreSQL (PostgreSQL tidak otomatis
     * membuat indeks pada kolom foreign key maupun kolom filter/sort).
     */
    public function up(): void
    {
        Schema::table('tenant_profiles', function (Blueprint $table) {
            $table->index('user_id', 'idx_tenant_profiles_user_id');
            $table->index('status', 'idx_tenant_profiles_status');
        });

        Schema::table('services', function (Blueprint $table) {
            $table->index(['tenant_id', 'is_active'], 'idx_services_tenant_active');
            $table->index(['subcategory_id', 'is_active'], 'idx_services_subcat_active');
        });

        Schema::table('subcategories', function (Blueprint $table) {
            $table->index('category_id', 'idx_subcategories_category_id');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['customer_id', 'created_at'], 'idx_bookings_customer_created');
            $table->index(['service_id', 'created_at'], 'idx_bookings_service_created');
            $table->index('created_at', 'idx_bookings_created_at');
        });

        Schema::table('messages', function (Blueprint $table) {
            $table->index(['conversation_id', 'read_at', 'sender_id'], 'idx_messages_unread_lookup');
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->index(['customer_id', 'updated_at'], 'idx_conversations_customer_updated');
            $table->index(['tenant_id', 'updated_at'], 'idx_conversations_tenant_updated');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->index(['fund_status', 'payout_due_at'], 'idx_payments_fund_due');
        });
    }

    public function down(): void
    {
        Schema::table('tenant_profiles', function (Blueprint $table) {
            $table->dropIndex('idx_tenant_profiles_user_id');
            $table->dropIndex('idx_tenant_profiles_status');
        });

        Schema::table('services', function (Blueprint $table) {
            $table->dropIndex('idx_services_tenant_active');
            $table->dropIndex('idx_services_subcat_active');
        });

        Schema::table('subcategories', function (Blueprint $table) {
            $table->dropIndex('idx_subcategories_category_id');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('idx_bookings_customer_created');
            $table->dropIndex('idx_bookings_service_created');
            $table->dropIndex('idx_bookings_created_at');
        });

        Schema::table('messages', function (Blueprint $table) {
            $table->dropIndex('idx_messages_unread_lookup');
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->dropIndex('idx_conversations_customer_updated');
            $table->dropIndex('idx_conversations_tenant_updated');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex('idx_payments_fund_due');
        });
    }
};
