<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SaveDepartmentRequest;
use App\Http\Resources\DepartmentResource;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Complaint;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class DepartmentController extends Controller
{
    /** Departments with workload aggregates (assigned/resolved/open/avg resolution hours). */
    public function index(): AnonymousResourceCollection
    {
        $departments = Department::with('categories')->orderBy('id')->get();

        // shortcut: aggregates computed in PHP over one plain query; move to
        // SQL grouping if complaints outgrow campus scale (tens of thousands)
        $rows = Complaint::whereNotNull('department_id')
            ->get(['department_id', 'status', 'created_at', 'resolved_at']);

        $byDepartment = $rows->groupBy('department_id');
        foreach ($departments as $department) {
            $mine = $byDepartment->get($department->id, collect());
            $resolved = $mine->where('status', 'resolved');
            $hours = $resolved->map(fn ($c) => $c->resolved_at && $c->created_at
                ? $c->created_at->diffInSeconds($c->resolved_at) / 3600
                : null)->filter();

            $department->assigned_count = $mine->count();
            $department->resolved_count = $resolved->count();
            $department->avg_hours = $hours->isNotEmpty() ? $hours->avg() : 0;
        }

        return DepartmentResource::collection($departments);
    }

    public function store(SaveDepartmentRequest $request): JsonResponse
    {
        $department = DB::transaction(function () use ($request) {
            $department = Department::create([
                'id' => Department::nextId(),
                ...$this->fields($request->validated()),
            ]);
            $this->syncCategories($department, $request->validated()['categories'] ?? []);

            return $department;
        });

        ActivityLog::record($request->user()->name, "created department {$department->name}", 'fa-building', 'blue');

        return response()->json(new DepartmentResource($department->load('categories')), 201);
    }

    public function update(SaveDepartmentRequest $request, Department $department): DepartmentResource
    {
        DB::transaction(function () use ($request, $department): void {
            $department->update($this->fields($request->validated()));
            $this->syncCategories($department, $request->validated()['categories'] ?? []);
        });

        ActivityLog::record($request->user()->name, "updated department {$department->name}", 'fa-building', 'blue');

        return new DepartmentResource($department->load('categories'));
    }

    public function setStatus(Request $request, Department $department): DepartmentResource
    {
        $data = $request->validate(['status' => ['required', 'in:active,inactive']]);

        $department->update(['status' => $data['status']]);

        $activated = $data['status'] === 'active';
        ActivityLog::record(
            $request->user()->name,
            ($activated ? 'activated' : 'deactivated')." department {$department->name}",
            'fa-building',
            $activated ? 'green' : 'red'
        );

        return new DepartmentResource($department->load('categories'));
    }

    private function fields(array $data): array
    {
        return [
            'name' => trim($data['name']),
            'code' => $data['code'],
            'description' => trim($data['description'] ?? ''),
            'head' => trim($data['head']),
            'email' => trim($data['email']),
            'phone' => trim($data['phone']),
            'location' => trim($data['location'] ?? ''),
            'status' => $data['status'],
        ];
    }

    /** A category routes to exactly one department: claiming it releases it elsewhere. */
    private function syncCategories(Department $department, array $categoryIds): void
    {
        Category::where('department_id', $department->id)
            ->whereNotIn('id', $categoryIds)
            ->update(['department_id' => null]);

        if ($categoryIds !== []) {
            Category::whereIn('id', $categoryIds)->update(['department_id' => $department->id]);
        }
    }
}
