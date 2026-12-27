<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreComplaintRequest;
use App\Http\Requests\UpdateComplaintRequest;
use App\Http\Resources\ComplaintResource;
use App\Models\ActivityLog;
use App\Models\Admin;
use App\Models\Category;
use App\Models\Complaint;
use App\Services\Ai\AiAnalyzer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ComplaintController extends Controller
{
    /** Students see their own complaints; an admin hitting this route sees all. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Complaint::with(ComplaintResource::WITH)->orderByDesc('created_at')->orderByDesc('id');

        if (! $request->user() instanceof Admin) {
            $query->where('student_id', $request->user()->getAuthIdentifier());
        }

        return ComplaintResource::collection($query->get());
    }

    public function adminIndex(): AnonymousResourceCollection
    {
        return ComplaintResource::collection(
            Complaint::with(ComplaintResource::WITH)->orderByDesc('created_at')->orderByDesc('id')->get()
        );
    }

    public function show(Request $request, Complaint $complaint): ComplaintResource
    {
        $this->authorizeView($request, $complaint);

        return new ComplaintResource($complaint->load(ComplaintResource::WITH));
    }

    public function store(StoreComplaintRequest $request, AiAnalyzer $ai): JsonResponse
    {
        $data = $request->validated();
        $student = $request->user();

        $prediction = $ai->analyze($data, Category::pluck('department_id', 'id')->all());

        $complaint = DB::transaction(function () use ($data, $student, $prediction) {
            $complaint = Complaint::create([
                'id' => Complaint::nextId(),
                'title' => trim($data['title']),
                'description' => trim($data['description']),
                'category' => $data['category'],
                'student_category' => $data['category'],
                'priority' => $prediction['priority'],
                'impact' => $data['impact'],
                'campus' => $data['campus'],
                'building' => $data['building'],
                'room' => trim($data['room']),
                'student_id' => $student->getAuthIdentifier(),
                'status' => 'submitted',
                'department_id' => null,
                'ai_category' => $prediction['category'],
                'ai_priority' => $prediction['priority'],
                'ai_department_id' => $prediction['department'],
                'confidence' => $prediction['confidence'],
                'ai_reviewed' => false,
                'attachment' => $this->storeAttachment($data['attachment'] ?? null),
            ]);

            $complaint->addEvent('submitted', 'Complaint submitted through the student portal.', $student->name);

            return $complaint;
        });

        $ai->index([
            'id' => $complaint->id,
            'text' => $complaint->title.'. '.$complaint->description,
            'category' => $complaint->category,
            'priority' => $complaint->priority,
            'status' => $complaint->status,
        ]);

        return response()->json(new ComplaintResource($complaint->load(ComplaintResource::WITH)), 201);
    }

    /** Admin review: category/priority/department overrides, status moves, updates and notes. */
    public function update(UpdateComplaintRequest $request, Complaint $complaint): ComplaintResource
    {
        $changes = $request->validated();
        $actor = $request->user()->name;

        DB::transaction(function () use ($complaint, $changes, $actor): void {
            $edited = [];
            foreach (['category' => 'category', 'priority' => 'priority', 'department' => 'department_id'] as $field => $column) {
                if (array_key_exists($field, $changes) && ($changes[$field] ?: null) !== $complaint->{$column}) {
                    $complaint->{$column} = $changes[$field] ?: null;
                    $edited[] = $field;
                }
            }
            $complaint->ai_reviewed = true;

            $departmentName = $complaint->department_id
                ? ($complaint->department()->first()->name ?? 'the responsible department')
                : 'the responsible department';

            $statusChanged = ! empty($changes['status']) && $changes['status'] !== $complaint->status;
            $updateText = trim($changes['update'] ?? '');

            if ($statusChanged) {
                $defaultNotes = [
                    'submitted' => 'Complaint re-opened by the complaint desk.',
                    'under-review' => 'Complaint is being reviewed by the complaint desk.',
                    'assigned' => "Complaint assigned to {$departmentName}.",
                    'in-progress' => "{$departmentName} has started work on this complaint.",
                    'resolved' => 'Complaint marked as resolved.',
                ];
                $complaint->status = $changes['status'];
                $complaint->addEvent($complaint->status, $updateText !== '' ? $updateText : $defaultNotes[$complaint->status], $actor);
                $complaint->resolved_at = $complaint->status === 'resolved' ? now() : null;
                if ($complaint->status !== 'resolved') {
                    $complaint->resolution = null;
                }
            } elseif ($updateText !== '') {
                $complaint->addEvent($complaint->status, $updateText, $actor);
            } elseif ($edited !== []) {
                ActivityLog::record($actor, 'updated '.implode(', ', $edited)." of {$complaint->id}", 'fa-pen-to-square', 'slate');
            }

            if ($complaint->status === 'resolved' && trim($changes['resolution'] ?? '') !== '') {
                $complaint->resolution = trim($changes['resolution']);
            }

            if (trim($changes['note'] ?? '') !== '') {
                $complaint->notes()->create([
                    'text' => trim($changes['note']),
                    'by_name' => $actor,
                    'created_at' => now(),
                ]);
            }

            $complaint->save();
        });

        return new ComplaintResource($complaint->load(ComplaintResource::WITH));
    }

    public function feedback(Request $request, Complaint $complaint): ComplaintResource
    {
        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:600'],
        ]);

        abort_unless($complaint->student_id === $request->user()->getAuthIdentifier(), 404, 'Complaint not found.');
        abort_unless($complaint->status === 'resolved', 422, 'Feedback can only be given for resolved complaints.');
        abort_if($complaint->feedbackEntry()->exists(), 422, 'Feedback has already been submitted for this complaint.');

        $complaint->feedbackEntry()->create([
            'rating' => $data['rating'],
            'comment_text' => trim($data['comment'] ?? ''),
            'created_at' => now(),
        ]);

        return new ComplaintResource($complaint->load(ComplaintResource::WITH));
    }

    private function authorizeView(Request $request, Complaint $complaint): void
    {
        if (! $request->user() instanceof Admin) {
            abort_unless($complaint->student_id === $request->user()->getAuthIdentifier(), 404, 'Complaint not found.');
        }
    }

    /** Decodes the data-URL upload, re-verifies it really is an image, stores it on the public disk. */
    private function storeAttachment(?string $dataUrl): ?string
    {
        if (! $dataUrl) {
            return null;
        }

        [$header, $base64] = explode(',', $dataUrl, 2);
        $binary = base64_decode($base64, strict: true);
        abort_if($binary === false || strlen($binary) > 2 * 1024 * 1024, 422, 'The attached photo could not be processed.');

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($binary);
        $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        abort_unless(isset($extensions[$mime]), 422, 'Only JPEG, PNG or WebP photos can be attached.');

        $path = 'complaints/'.Str::uuid().'.'.$extensions[$mime];
        Storage::disk('public')->put($path, $binary);

        return $path;
    }
}
