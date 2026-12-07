<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_EMAIL', 'admin@jogjahub.test');
        $password = env('ADMIN_PASSWORD', 'password123');

        // Idempotent: tidak membuat duplikat jika seeder dijalankan ulang
        User::firstOrCreate(
            ['email' => $email],
            [
                'name'              => 'Admin JogjaHub',
                'password'          => Hash::make($password),
                'role'              => UserRole::ADMIN->value,
                'email_verified_at' => now(),
            ]
        );
    }
}
