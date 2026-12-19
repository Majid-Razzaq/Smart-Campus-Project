<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * Serializes a complaint exactly as the existing frontend expects it
 * (the shape previously produced by enrich() in the prototype's api.js).
 * Eager-load: student, department, aiDepartment, events, notes, feedbackEntry.
 */
class ComplaintResource extends JsonResource
{
    public const WITH = ['student', 'department', 'aiDepartment', 'events', 'notes', 'feedbackEntry'];

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'studentCategory' => $this->student_category,
            'priority' => $this->priority,
            'impact' => $this->impact,
            'campus' => $this->campus,
            'building' => $this->building,
            'room' => $this->room,
            'studentId' => $this->student_id,
            'status' => $this->status,
            'department' => $this->department_id,
            'aiCategory' => $this->ai_category,
            'aiPriority' => $this->ai_priority,
            'aiDepartment' => $this->ai_department_id,
            'confidence' => (float) $this->confidence,
            'aiReviewed' => (bool) $this->ai_reviewed,
            'createdAt' => self::iso($this->created_at),
            'updatedAt' => self::iso($this->updated_at),
            'resolvedAt' => self::iso($this->resolved_at),
            'resolution' => $this->resolution ?? '',
            'timeline' => $this->events->map(fn ($event) => [
                'status' => $event->status,
                'at' => self::iso($event->created_at),
                'by' => $event->by_name,
                'note' => $event->note,
            ])->values(),
            'notes' => $this->notes->map(fn ($note) => [
                'text' => $note->text,
                'by' => $note->by_name,
                'at' => self::iso($note->created_at),
            ])->values(),
            'feedback' => $this->feedbackEntry ? [
                'rating' => $this->feedbackEntry->rating,
                'comment' => $this->feedbackEntry->comment_text ?? '',
                'at' => self::iso($this->feedbackEntry->created_at),
            ] : null,
            'attachment' => $this->attachment ? Storage::disk('public')->url($this->attachment) : null,
            'studentName' => $this->student->name ?? 'Former student',
            'departmentName' => $this->department->name ?? 'Not assigned',
            'aiDepartmentName' => $this->aiDepartment->name ?? 'Not mapped',
        ];
    }

    /** ISO-8601 with milliseconds in UTC, matching JavaScript's Date#toISOString(). */
    public static function iso(?\DateTimeInterface $date): ?string
    {
        return $date?->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d\TH:i:s.v\Z');
    }
}
