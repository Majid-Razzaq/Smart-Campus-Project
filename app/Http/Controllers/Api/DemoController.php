<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Artisan;

/**
 * "Reset demo data" button on the profile pages: re-runs the seeder.
 * Disabled unless APP_DEMO_ENABLED=true (never enable in production).
 */
class DemoController extends Controller
{
    public function __invoke(): JsonResponse
    {
        abort_unless(config('app.demo_enabled'), 403, 'Demo reset is disabled on this installation.');

        Artisan::call('db:seed', ['--force' => true]);

        return response()->json(['ok' => true]);
    }
}
