<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('complaints', function (Blueprint $table): void {
            $table->string('id', 12)->primary(); // e.g. CMP-1241
            $table->string('title', 160);
            $table->text('description');
            $table->string('category', 20);          // current category (admin may override)
            $table->string('student_category', 20);  // what the student originally selected
            $table->string('priority', 10);
            $table->string('impact', 12);
            $table->string('campus', 40);
            $table->string('building', 60);
            $table->string('room', 60);
            $table->string('student_id', 20);
            $table->string('status', 15)->default('submitted');
            $table->string('department_id', 10)->nullable();
            $table->string('ai_category', 20);
            $table->string('ai_priority', 10);
            $table->string('ai_department_id', 10)->nullable();
            $table->decimal('confidence', 4, 2)->default(0);
            $table->boolean('ai_reviewed')->default(false);
            $table->text('resolution')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->string('attachment')->nullable(); // public storage path
            $table->timestamps();

            $table->foreign('student_id')->references('id')->on('students');
            $table->foreign('department_id')->references('id')->on('departments')->nullOnDelete();
            $table->foreign('ai_department_id')->references('id')->on('departments')->nullOnDelete();
            $table->foreign('category')->references('id')->on('categories');
            $table->index('status');
            $table->index(['student_id', 'status']);
        });

        Schema::create('complaint_events', function (Blueprint $table): void {
            $table->id();
            $table->string('complaint_id', 12);
            $table->string('status', 15);
            $table->string('note', 600);
            $table->string('by_name', 80);
            $table->timestamp('created_at');
            $table->foreign('complaint_id')->references('id')->on('complaints')->cascadeOnDelete();
            $table->index(['complaint_id', 'created_at']);
        });

        Schema::create('complaint_notes', function (Blueprint $table): void {
            $table->id();
            $table->string('complaint_id', 12);
            $table->string('text', 600);
            $table->string('by_name', 80);
            $table->timestamp('created_at');
            $table->foreign('complaint_id')->references('id')->on('complaints')->cascadeOnDelete();
        });

        Schema::create('feedback', function (Blueprint $table): void {
            $table->string('complaint_id', 12)->primary();
            $table->unsignedTinyInteger('rating');
            $table->string('comment_text', 600)->nullable(); // "comment" is an Oracle reserved word
            $table->timestamp('created_at');
            $table->foreign('complaint_id')->references('id')->on('complaints')->cascadeOnDelete();
        });

        if (DB::connection()->getDriverName() === 'oracle') {
            // Seeder advances this past the highest seeded complaint number.
            DB::statement('CREATE SEQUENCE complaints_seq START WITH 1001 NOCACHE');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback');
        Schema::dropIfExists('complaint_notes');
        Schema::dropIfExists('complaint_events');
        Schema::dropIfExists('complaints');

        if (DB::connection()->getDriverName() === 'oracle') {
            DB::statement('DROP SEQUENCE complaints_seq');
        }
    }
};
