<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreStudentRequest;
use App\Http\Resources\StudentResource;
use App\Models\ActivityLog;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class StudentController extends Controller
{
    /** Default password for admin-created accounts, matching the documented demo flow. */
    private const DEFAULT_PASSWORD = 'Student@123';

    public function index(): AnonymousResourceCollection
    {
        return StudentResource::collection(Student::orderByDesc('created_at')->get());
    }

    public function store(StoreStudentRequest $request): JsonResponse
    {
        $data = $request->validated();

        $student = Student::create([
            ...$data,
            'phone' => trim($data['phone'] ?? ''),
            'password' => self::DEFAULT_PASSWORD,
        ]);

        ActivityLog::record($request->user()->name, "added student {$student->name} ({$student->id})", 'fa-user-plus', 'blue');

        return response()->json(new StudentResource($student), 201);
    }

    public function update(StoreStudentRequest $request, Student $student): StudentResource
    {
        $student->update($request->safe()->except('id'));

        ActivityLog::record($request->user()->name, "updated the profile of {$student->name}", 'fa-user-pen', 'slate');

        return new StudentResource($student);
    }

    public function setStatus(Request $request, Student $student): StudentResource
    {
        $data = $request->validate(['status' => ['required', 'in:active,inactive']]);

        $student->update(['status' => $data['status']]);

        $activated = $data['status'] === 'active';
        ActivityLog::record(
            $request->user()->name,
            ($activated ? 'activated' : 'deactivated')." the account of {$student->name}",
            $activated ? 'fa-user-check' : 'fa-user-slash',
            $activated ? 'green' : 'red'
        );

        return new StudentResource($student);
    }
}
