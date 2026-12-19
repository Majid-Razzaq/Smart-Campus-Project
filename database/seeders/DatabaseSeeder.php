<?php

namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Seeds the full demo dataset exported from the frontend prototype
 * (database/data/seed.json: 8 departments, 24 students, 1 admin,
 * 240 complaints with timelines, notes and feedback).
 *
 * Demo credentials — student FA24-BSCS-112 / Student@123,
 * admin admin@uni.edu.pk / Admin@123.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $seed = json_decode(file_get_contents(database_path('data/seed.json')), true);

        // Children before parents; complaints before categories (FK).
        foreach (['feedback', 'complaint_notes', 'complaint_events', 'complaints', 'activity_logs', 'categories', 'students', 'admins', 'departments'] as $table) {
            DB::table($table)->delete();
        }

        DB::table('departments')->insert(array_map(fn (array $d) => [
            'id' => $d['id'],
            'code' => $d['code'],
            'name' => $d['name'],
            'description' => $d['description'],
            'head' => $d['head'],
            'email' => $d['email'],
            'phone' => $d['phone'],
            'location' => $d['location'],
            'status' => $d['status'],
            'created_at' => now(),
            'updated_at' => now(),
        ], $seed['departments']));

        $categoryDepartment = [];
        foreach ($seed['departments'] as $department) {
            foreach ($department['categories'] as $categoryId) {
                $categoryDepartment[$categoryId] = $department['id'];
            }
        }
        DB::table('categories')->insert(array_map(fn (array $c) => [
            'id' => $c['id'],
            'name' => $c['name'],
            'icon' => $c['icon'],
            'color' => $c['color'],
            'department_id' => $categoryDepartment[$c['id']] ?? null,
        ], $seed['reference']['categories']));

        $studentPassword = Hash::make('Student@123');
        DB::table('students')->insert(array_map(fn (array $s) => [
            'id' => $s['id'],
            'name' => $s['name'],
            'email' => $s['email'],
            'phone' => $s['phone'],
            'department' => $s['department'],
            'semester' => $s['semester'],
            'status' => $s['status'],
            'password' => $studentPassword,
            'created_at' => Carbon::parse($s['registeredAt']),
            'updated_at' => Carbon::parse($s['registeredAt']),
        ], $seed['students']));

        Admin::create([
            'name' => $seed['admin']['name'],
            'email' => $seed['admin']['email'],
            'phone' => $seed['admin']['phone'],
            'role' => $seed['admin']['role'],
            'password' => 'Admin@123',
        ]);

        $complaints = [];
        $events = [];
        $notes = [];
        $feedback = [];
        $maxNumber = 1000;

        foreach ($seed['complaints'] as $c) {
            $maxNumber = max($maxNumber, (int) substr($c['id'], 4));
            $complaints[] = [
                'id' => $c['id'],
                'title' => $c['title'],
                'description' => $c['description'],
                'category' => $c['category'],
                'student_category' => $c['studentCategory'],
                'priority' => $c['priority'],
                'impact' => $c['impact'],
                'campus' => $c['campus'],
                'building' => $c['building'],
                'room' => $c['room'],
                'student_id' => $c['studentId'],
                'status' => $c['status'],
                'department_id' => $c['department'],
                'ai_category' => $c['aiCategory'],
                'ai_priority' => $c['aiPriority'],
                'ai_department_id' => $c['aiDepartment'],
                'confidence' => $c['confidence'],
                'ai_reviewed' => (int) $c['aiReviewed'],
                'resolution' => $c['resolution'] !== '' ? $c['resolution'] : null,
                'resolved_at' => $c['resolvedAt'] ? Carbon::parse($c['resolvedAt']) : null,
                'attachment' => null,
                'created_at' => Carbon::parse($c['createdAt']),
                'updated_at' => Carbon::parse($c['updatedAt']),
            ];

            foreach ($c['timeline'] as $event) {
                $events[] = [
                    'complaint_id' => $c['id'],
                    'status' => $event['status'],
                    'note' => $event['note'],
                    'by_name' => $event['by'],
                    'created_at' => Carbon::parse($event['at']),
                ];
            }

            foreach ($c['notes'] as $note) {
                $notes[] = [
                    'complaint_id' => $c['id'],
                    'text' => $note['text'],
                    'by_name' => $note['by'],
                    'created_at' => Carbon::parse($note['at']),
                ];
            }

            if ($c['feedback']) {
                $feedback[] = [
                    'complaint_id' => $c['id'],
                    'rating' => $c['feedback']['rating'],
                    'comment_text' => $c['feedback']['comment'],
                    'created_at' => Carbon::parse($c['feedback']['at']),
                ];
            }
        }

        foreach (array_chunk($complaints, 50) as $chunk) {
            DB::table('complaints')->insert($chunk);
        }
        foreach (array_chunk($events, 100) as $chunk) {
            DB::table('complaint_events')->insert($chunk);
        }
        foreach (array_chunk($notes, 100) as $chunk) {
            DB::table('complaint_notes')->insert($chunk);
        }
        foreach (array_chunk($feedback, 100) as $chunk) {
            DB::table('feedback')->insert($chunk);
        }

        // New complaints continue numbering after the seeded data.
        if (DB::connection()->getDriverName() === 'oracle') {
            DB::statement('DROP SEQUENCE complaints_seq');
            DB::statement('CREATE SEQUENCE complaints_seq START WITH '.($maxNumber + 1).' NOCACHE');
            DB::statement('DROP SEQUENCE departments_seq');
            DB::statement('CREATE SEQUENCE departments_seq START WITH '.(count($seed['departments']) + 1).' NOCACHE');
        }
    }
}
