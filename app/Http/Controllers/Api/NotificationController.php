<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Models\Admin;
use App\Models\Complaint;
use App\Models\ComplaintEvent;
use App\Support\Reference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Notifications are derived from complaint state (no notifications table):
 * students see status changes on their complaints, the admin sees new and
 * critical complaints. "Unread" compares against the user's read marker.
 */
class NotificationController extends Controller
{
    private const LIMIT = 8;

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $readAt = $user->notifications_read_at;

        if ($user instanceof Admin) {
            $items = Complaint::where('status', 'submitted')
                ->orWhere(fn ($q) => $q->where('priority', 'critical')->where('status', '!=', 'resolved'))
                ->orderByDesc('created_at')
                ->limit(self::LIMIT)
                ->get()
                ->map(fn (Complaint $c) => [
                    'id' => $c->id,
                    'at' => ComplaintResource::iso($c->created_at),
                    'status' => $c->priority === 'critical' ? 'critical' : 'submitted',
                    'title' => $c->priority === 'critical' ? "Critical: {$c->id}" : "New complaint {$c->id}",
                    'text' => $c->title,
                    'unread' => ! $readAt || $c->created_at->gt($readAt),
                ]);
        } else {
            $items = ComplaintEvent::whereHas('complaint', fn ($q) => $q->where('student_id', $user->getAuthIdentifier()))
                ->where('status', '!=', 'submitted')
                ->with('complaint')
                ->orderByDesc('created_at')
                ->limit(self::LIMIT)
                ->get()
                ->map(fn (ComplaintEvent $event) => [
                    'id' => $event->complaint_id,
                    'at' => ComplaintResource::iso($event->created_at),
                    'status' => $event->status,
                    'title' => "{$event->complaint_id} is now ".(Reference::STATUS_LABELS[$event->status] ?? $event->status),
                    'text' => $event->complaint->title,
                    'unread' => ! $readAt || $event->created_at->gt($readAt),
                ]);
        }

        return response()->json($items->values());
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $request->user()->forceFill(['notifications_read_at' => now()])->save();

        return response()->json(['ok' => true]);
    }
}
