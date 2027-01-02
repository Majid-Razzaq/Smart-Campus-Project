<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\StudentResource;
use App\Models\Student;
use App\Support\BootData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class StudentAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'identifier' => ['required', 'string'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $identifier = strtolower(trim($data['identifier']));
        $student = Student::whereRaw('LOWER(email) = ?', [$identifier])
            ->orWhereRaw('LOWER(id) = ?', [$identifier])
            ->first();

        if (! $student || ! Hash::check($data['password'], $student->password)) {
            throw ValidationException::withMessages(['identifier' => 'Incorrect student ID/email or password.']);
        }

        if (! $student->isActive()) {
            throw ValidationException::withMessages(['identifier' => 'This account is deactivated. Please contact the Student Affairs office.']);
        }

        Auth::guard('student')->login($student, (bool) ($data['remember'] ?? false));
        $request->session()->regenerate();

        $response = response()->json(BootData::session($student));

        $response->withCookie(cookie(
            config('session.cookie'),
            $request->session()->getId(),
            config('session.lifetime'),
            config('session.path'),
            config('session.domain'),
            (bool) config('session.secure'),
            (bool) config('session.http_only'),
            false,
            config('session.same_site')
        ));

        return $response;
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $student = Student::create([
            'id' => $data['studentId'],
            'name' => trim($data['name']),
            'email' => $data['email'],
            'phone' => '',
            'department' => $data['department'],
            'semester' => $data['semester'],
            'status' => 'active',
            'password' => $data['password'],
        ]);

        return response()->json(new StudentResource($student), 201);
    }

    /** Shared by both portals; clears whichever guard is signed in. */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('student')->logout();
        Auth::guard('admin')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['ok' => true]);
    }

    /**
     * Accepts the request and always answers generically so account emails
     * can't be probed. Wire Laravel's password broker + mail here when an
     * outbound mail channel exists.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        return response()->json(['ok' => true]);
    }
}
