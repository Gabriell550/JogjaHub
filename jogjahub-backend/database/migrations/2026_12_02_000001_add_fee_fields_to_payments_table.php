<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Komisi platform 5% dan nominal bersih untuk tenant
            $table->unsignedBigInteger('platform_fee')->nullable()->after('amount');
            $table->unsignedBigInteger('net_amount')->nullable()->after('platform_fee');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['platform_fee', 'net_amount']);
        });
    }
};
