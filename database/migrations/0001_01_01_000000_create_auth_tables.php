<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admins', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 80);
            $table->string('email', 120)->unique();
            $table->string('phone', 30)->nullable();
            $table->string('role', 80)->nullable();
            $table->string('password');
            $table->rememberToken();
            $table->timestamp('notifications_read_at')->nullable();
            $table->timestamps();
        });

        Schema::create('students', function (Blueprint $table): void {
            $table->string('id', 20)->primary(); // university student ID, e.g. FA24-BSCS-112
            $table->string('name', 80);
            $table->string('email', 120)->unique();
            $table->string('phone', 30)->nullable();
            $table->string('department', 60); // academic program
            $table->unsignedTinyInteger('semester');
            $table->string('status', 10)->default('active');
            $table->string('password');
            $table->rememberToken();
            $table->timestamp('notifications_read_at')->nullable();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table): void {
            $table->string('email', 120)->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('students');
        Schema::dropIfExists('admins');
    }
};
