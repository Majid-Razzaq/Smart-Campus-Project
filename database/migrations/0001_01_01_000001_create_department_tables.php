<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table): void {
            $table->string('id', 10)->primary(); // e.g. DEP-01
            $table->string('code', 10)->unique();
            $table->string('name', 80)->unique();
            $table->string('description', 400)->nullable();
            $table->string('head', 80);
            $table->string('email', 120);
            $table->string('phone', 30);
            $table->string('location', 120)->nullable();
            $table->string('status', 10)->default('active');
            $table->timestamps();
        });

        // Fixed problem categories; department_id is the category → department routing.
        Schema::create('categories', function (Blueprint $table): void {
            $table->string('id', 20)->primary(); // e.g. 'plumbing'
            $table->string('name', 60);
            $table->string('icon', 40);
            $table->string('color', 10);
            $table->string('department_id', 10)->nullable();
            $table->foreign('department_id')->references('id')->on('departments')->nullOnDelete();
        });

        if (DB::connection()->getDriverName() === 'oracle') {
            DB::statement('CREATE SEQUENCE departments_seq START WITH 9 NOCACHE');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('categories');
        Schema::dropIfExists('departments');

        if (DB::connection()->getDriverName() === 'oracle') {
            DB::statement('DROP SEQUENCE departments_seq');
        }
    }
};
