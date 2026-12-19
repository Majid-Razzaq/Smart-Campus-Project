<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Http\Resources\DepartmentResource;
use App\Models\ActivityLog;
use App\Models\Admin;
use App\Models\Category;
use App\Models\Complaint;
use App\Models\Department;
use App\Services\Ai\AiAnalyzer;
use App\Support\Reference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiController extends Controller
{
    public function __construct(private readonly AiAnalyzer $ai)
    {
    }

    /** Full AI explanation for one complaint: prediction reasoning + similar past complaints. */
    public function analysis(Request $request, Complaint $complaint): JsonResponse
    {
        if (! $request->user() instanceof Admin) {
            abort_unless($complaint->student_id === $request->user()->getAuthIdentifier(), 404, 'Complaint not found.');
        }

        $enriched = (new ComplaintResource($complaint->load(ComplaintResource::WITH)))->resolve();
        $similar = $this->ai->similar(
            $complaint->title.' '.$complaint->description,
            $this->candidates(),
            limit: 3,
            excludeId: $complaint->id
        );

        return response()->json([
            'complaint' => $enriched,
            'similar' => $similar,
            ...$this->explain($enriched, $similar),
        ]);
    }

    public function similar(Request $request): JsonResponse
    {
        $data = $request->validate([
            'text' => ['required', 'string', 'max:2000'],
            'limit' => ['nullable', 'integer', 'between:1,10'],
        ]);

        return response()->json(
            $this->ai->similar($data['text'], $this->candidates(), (int) ($data['limit'] ?? 5))
        );
    }

    /** Admin confirms or corrects an AI category prediction (stored as training feedback). */
    public function review(Request $request, Complaint $complaint): JsonResponse
    {
        $data = $request->validate(['category' => ['required', 'exists:categories,id']]);

        $complaint->update(['category' => $data['category'], 'ai_reviewed' => true]);

        $correct = $data['category'] === $complaint->ai_category;
        $categoryName = Category::find($data['category'])->name;
        ActivityLog::record(
            $request->user()->name,
            $correct
                ? "confirmed the AI prediction for {$complaint->id}"
                : "corrected the AI category of {$complaint->id} to {$categoryName}",
            'fa-wand-magic-sparkles',
            $correct ? 'green' : 'amber'
        );

        return response()->json(new ComplaintResource($complaint->load(ComplaintResource::WITH)));
    }

    /** Category → department routing used by the classifier and auto-assignment. */
    public function saveMapping(Request $request): JsonResponse
    {
        $data = $request->validate([
            'mapping' => ['required', 'array'],
            'mapping.*' => ['nullable', 'exists:departments,id'],
        ]);

        foreach ($data['mapping'] as $categoryId => $departmentId) {
            Category::where('id', $categoryId)->update(['department_id' => $departmentId ?: null]);
        }

        ActivityLog::record($request->user()->name, 'updated the category → department mapping', 'fa-sitemap', 'violet');

        return response()->json(DepartmentResource::collection(Department::with('categories')->orderBy('id')->get()));
    }

    /** @return list<array> every complaint in frontend shape, for similarity search */
    private function candidates(): array
    {
        // shortcut: loads all complaints for in-PHP similarity; replace with the
        // Flask/ChromaDB service (AI_DRIVER=flask) before the table grows large
        return ComplaintResource::collection(
            Complaint::with(ComplaintResource::WITH)->orderByDesc('created_at')->get()
        )->resolve();
    }

    /**
     * Human-readable explanation of a prediction, ported from the prototype
     * so the AI Analysis page renders identically.
     */
    private function explain(array $c, array $similar): array
    {
        $live = $this->ai->analyze([
            'title' => $c['title'],
            'description' => $c['description'],
            'category' => $c['category'],
            'impact' => $c['impact'],
        ], Category::pluck('department_id', 'id')->all());

        $categoryNames = Category::pluck('name', 'id')->all();
        $words = $live['matched'][$c['aiCategory']] ?? [];
        $categoryName = $categoryNames[$c['aiCategory']] ?? $c['aiCategory'];
        $impactLabel = Reference::IMPACT_LABELS[$c['impact']] ?? 'Not specified';
        $aiDepartment = $c['aiDepartment'] ? Department::find($c['aiDepartment']) : null;

        $reasons = [];
        $reasons[] = $words !== []
            ? sprintf('Found %d term%s commonly used in %s reports.', count($words), count($words) > 1 ? 's' : '', $categoryName)
            : "No strong keywords found; the category relies on the student's selection and similar reports.";

        if (! empty($c['studentCategory']) && $c['studentCategory'] !== $c['aiCategory']) {
            $studentCategoryName = $categoryNames[$c['studentCategory']] ?? $c['studentCategory'];
            $reasons[] = "The student selected “{$studentCategoryName}”, but the wording matches “{$categoryName}” more closely.";
        }

        $reasons[] = $live['urgent'] !== []
            ? sprintf('Safety-related wording (%s) raised the recommended priority.', implode(', ', array_slice($live['urgent'], 0, 3)))
            : "No safety-related wording detected, so priority mainly follows the reported impact (“{$impactLabel}”).";

        $reasons[] = $similar !== []
            ? sprintf('%d similar past complaint%s found; the closest is %d%% similar.', count($similar), count($similar) > 1 ? 's' : '', (int) round($similar[0]['score'] * 100))
            : 'No closely matching past complaints were found.';

        $reasons[] = $aiDepartment
            ? "{$categoryName} complaints are routed to {$aiDepartment->name} in the current category mapping."
            : "{$categoryName} is not mapped to any department yet. An administrator must assign it manually.";

        // Probability-style breakdown: predicted category + two runners-up
        $others = $live['scores'];
        unset($others[$c['aiCategory']]);
        arsort($others);
        $others = array_slice($others, 0, 2, preserve_keys: true);
        $rest = 1 - $c['confidence'];
        $sum = array_sum($others);

        $distribution = [['category' => $c['aiCategory'], 'value' => $c['confidence']]];
        $index = 0;
        foreach ($others as $category => $score) {
            $distribution[] = [
                'category' => $category,
                'value' => round($sum > 0 ? $rest * ($score / $sum) : $rest * ($index === 0 ? 0.6 : 0.4), 2),
            ];
            $index++;
        }

        return [
            'keywords' => $words,
            'urgent' => $live['urgent'],
            'reasons' => $reasons,
            'distribution' => $distribution,
        ];
    }
}
