<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Models\Complaint;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Yajra\DataTables\Facades\DataTables;

/**
 * Yajra server-side endpoints speaking the DataTables request protocol
 * (draw/start/length/search/order), for the admin students and complaints
 * grids. assets/js/api.js consumes them with length=-1 to feed the current
 * client-rendered tables; pointing a jQuery DataTable at them needs no
 * backend change.
 */
class DataTablesController extends Controller
{
    public function students(): JsonResponse
    {
        return DataTables::eloquent(Student::query())
            ->addColumn('registeredAt', fn (Student $student) => ComplaintResource::iso($student->created_at))
            ->orderColumn('registeredAt', 'created_at $1')
            ->toJson();
    }

    public function complaints(): JsonResponse
    {
        return DataTables::eloquent(Complaint::query()->with(['student', 'department']))
            ->addColumn('studentName', fn (Complaint $c) => $c->student->name ?? 'Former student')
            ->addColumn('departmentName', fn (Complaint $c) => $c->department->name ?? 'Not assigned')
            ->addColumn('createdAt', fn (Complaint $c) => ComplaintResource::iso($c->created_at))
            ->orderColumn('createdAt', 'created_at $1')
            ->toJson();
    }
}
