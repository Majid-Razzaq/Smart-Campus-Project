<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudentResource;
use App\Models\Admin;
use App\Support\BootData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(
            $user instanceof Admin ? $user : new StudentResource($user)
        );
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user instanceof Admin) {
            $data = $request->validate([
                'name' => ['required', 'string', 'max:80'],
                'email' => ['required', 'email', 'max:120', Rule::unique('admins', 'email')->ignore($user->id)],
                'phone' => ['nullable', 'string', 'max:30'],
            ]);
            $user->update([
                'name' => trim($data['name']),
                'email' => strtolower(trim($data['email'])),
                'phone' => trim($data['phone'] ?? ''),
            ]);

            return response()->json($user);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:30'],
            'department' => ['required', 'string', 'max:60'],
            'semester' => ['required', 'integer', 'between:1,8'],
        ]);
        $user->update([
            'name' => trim($data['name']),
            'phone' => trim($data['phone'] ?? ''),
            'department' => $data['department'],
            'semester' => $data['semester'],
        ]);

        return response()->json(new StudentResource($user));
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'currentPassword' => ['required', 'string'],
            'newPassword' => ['required', 'string', 'min:8', 'max:100'],
        ]);

        $user = $request->user();

        if (! Hash::check($data['currentPassword'], $user->password)) {
            throw ValidationException::withMessages(['currentPassword' => 'Your current password is incorrect.']);
        }

        $user->update(['password' => $data['newPassword']]);

        return response()->json(['ok' => true, 'session' => BootData::session($user)]);
    }
}
