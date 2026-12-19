<?php

namespace App\Support;

use App\Models\Admin;
use App\Models\Complaint;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Facades\Auth;

/**
 * Per-page payload embedded by resources/views/partials/boot.blade.php and
 * read synchronously by assets/js/api.js (session + sidebar badge counts).
 */
class BootData
{
    public static function current(): array
    {
        // Both guards can hold sessions in one browser; the URL decides the portal.
        $user = request()->is('admin*')
            ? Auth::guard('admin')->user() ?? Auth::guard('student')->user()
            : Auth::guard('student')->user() ?? Auth::guard('admin')->user();

        return [
            'base' => url('/'),
            'session' => $user ? self::session($user) : null,
            'navCounts' => $user ? self::navCounts($user) : new \stdClass,
        ];
    }

    public static function session(Authenticatable $user): array
    {
        return [
            'role' => $user instanceof Admin ? 'admin' : 'student',
            'userId' => $user->getAuthIdentifier(),
            'name' => $user->name,
            'email' => $user->email,
        ];
    }

    public static function navCounts(Authenticatable $user): array
    {
        if ($user instanceof Admin) {
            return [
                'complaints' => Complaint::where('status', 'submitted')->count(),
                'ai-management' => Complaint::where('ai_reviewed', false)->count(),
            ];
        }

        return [
            'complaint-tracking' => Complaint::where('student_id', $user->getAuthIdentifier())
                ->where('status', '!=', 'resolved')
                ->count(),
        ];
    }
}
