<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Models\ActivityLog;
use App\Models\ComplaintEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin dashboard activity feed: explicit admin actions (activity_logs)
 * merged with activity derived from complaint timeline events.
 */
class ActivityController extends Controller
{
    private const EVENT_VERBS = [
        'under-review' => ['started reviewing', 'fa-magnifying-glass', 'violet'],
        'assigned' => ['assigned', 'fa-user-check', 'blue'],
        'in-progress' => ['started work on', 'fa-screwdriver-wrench', 'amber'],
        'resolved' => ['resolved', 'fa-circle-check', 'green'],
    ];

    public function index(Request $request): JsonResponse
    {
        $limit = min(50, max(1, (int) $request->query('limit', 8)));

        $logged = ActivityLog::orderByDesc('created_at')->limit($limit)->get()
            ->map(fn (ActivityLog $log) => [
                'at' => ComplaintResource::iso($log->created_at),
                'actor' => $log->actor,
                'action' => $log->action,
                'icon' => $log->icon,
                'tone' => $log->tone,
            ]);

        $derived = ComplaintEvent::whereIn('status', array_keys(self::EVENT_VERBS))
            ->with('complaint.department')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(function (ComplaintEvent $event) {
                [$verb, $icon, $tone] = self::EVENT_VERBS[$event->status];
                $target = $event->status === 'assigned' && $event->complaint->department
                    ? "{$event->complaint_id} to {$event->complaint->department->name}"
                    : $event->complaint_id;

                return [
                    'at' => ComplaintResource::iso($event->created_at),
                    'actor' => $event->by_name,
                    'action' => "{$verb} {$target}",
                    'icon' => $icon,
                    'tone' => $tone,
                ];
            });

        return response()->json(
            $logged->concat($derived)->sortByDesc('at')->take($limit)->values()
        );
    }
}
