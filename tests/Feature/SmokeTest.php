<?php

namespace Tests\Feature;

use App\Models\Complaint;
use App\Models\Student;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * End-to-end smoke test over the seeded demo data (SQLite in memory):
 * run with `php artisan test` once the PHP 8.3 environment exists.
 */
class SmokeTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    public function test_student_can_log_in_with_id_or_email(): void
    {
        $this->postJson('/student/login', ['identifier' => 'fa24-bscs-112', 'password' => 'Student@123'])
            ->assertOk()
            ->assertJsonPath('role', 'student')
            ->assertJsonPath('userId', 'FA24-BSCS-112');

        // The authenticated session must survive the login response and authorize the next page request.
        $this->get('/student/dashboard')->assertOk();

        $this->postJson('/student/login', ['identifier' => 'FA24-BSCS-112', 'password' => 'wrong'])
            ->assertStatus(422);
    }

    public function test_student_pages_require_login_and_api_scopes_to_owner(): void
    {
        $this->get('/student/dashboard')->assertRedirect('/student/login');

        $student = Student::find('FA24-BSCS-112');
        $own = $this->actingAs($student, 'student')->getJson('/api/complaints')->assertOk()->json();
        $this->assertNotEmpty($own);
        $this->assertTrue(collect($own)->every(fn ($c) => $c['studentId'] === 'FA24-BSCS-112'));

        // Another student's complaint is invisible
        $foreign = Complaint::where('student_id', '!=', 'FA24-BSCS-112')->first();
        $this->actingAs($student, 'student')->getJson("/api/complaints/{$foreign->id}")->assertNotFound();
    }

    public function test_complaint_submission_runs_ai_analysis_and_timeline(): void
    {
        $student = Student::find('FA24-BSCS-112');

        $response = $this->actingAs($student, 'student')->postJson('/api/complaints', [
            'title' => 'Water leaking from washroom ceiling tiles',
            'description' => 'Water is dripping from the ceiling and the floor is slippery, someone may get injured.',
            'category' => 'plumbing',
            'impact' => 'safety',
            'campus' => 'Main Campus',
            'building' => 'Central Library',
            'room' => 'Ground Floor',
        ])->assertCreated();

        $response->assertJsonPath('status', 'submitted')
            ->assertJsonPath('aiCategory', 'plumbing')
            ->assertJsonPath('priority', 'critical') // safety impact + urgent wording
            ->assertJsonCount(1, 'timeline');

        $this->assertStringStartsWith('CMP-', $response->json('id'));
    }

    public function test_admin_can_update_complaint_and_student_can_rate_resolution(): void
    {
        $admin = \App\Models\Admin::first();
        $complaint = Complaint::where('status', 'submitted')->first();

        $this->actingAs($admin, 'admin')->patchJson("/api/admin/complaints/{$complaint->id}", [
            'status' => 'resolved',
            'resolution' => 'Fixed during the smoke test.',
        ])->assertOk()->assertJsonPath('status', 'resolved')->assertJsonPath('aiReviewed', true);

        $owner = $complaint->student;
        $this->actingAs($owner, 'student')->postJson("/api/complaints/{$complaint->id}/feedback", [
            'rating' => 5,
            'comment' => 'Great work.',
        ])->assertOk()->assertJsonPath('feedback.rating', 5);

        // Second rating is rejected
        $this->actingAs($owner, 'student')->postJson("/api/complaints/{$complaint->id}/feedback", [
            'rating' => 4,
        ])->assertStatus(422);
    }

    public function test_admin_endpoints_reject_students(): void
    {
        $student = Student::find('FA24-BSCS-112');

        $this->actingAs($student, 'student')->getJson('/api/admin/students')->assertUnauthorized();
    }
}
