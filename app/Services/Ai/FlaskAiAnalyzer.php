<?php

namespace App\Services\Ai;

use Illuminate\Support\Facades\Http;

/**
 * Future Python integration (structure only — no Python exists yet).
 *
 * The Flask service will expose:
 *   POST {AI_SERVICE_URL}/ai/analyze  → Scikit-learn classifier
 *     body: { title, description, category, impact }
 *     resp: { category, priority, department, confidence, keywords, matched, urgent, scores }
 *   POST {AI_SERVICE_URL}/ai/similar  → ChromaDB cosine search on Sentence Transformer embeddings
 *     body: { text, limit, exclude_id }
 *     resp: [ { id, score } ]  (this class joins them back onto complaints)
 *
 * Enable with AI_DRIVER=flask once the service is deployed. Until then the
 * keyword analyzer stays bound (see AppServiceProvider) and every failure
 * here falls back to it, so complaint submission never breaks.
 */
class FlaskAiAnalyzer implements AiAnalyzer
{
    public function __construct(private readonly KeywordAiAnalyzer $fallback)
    {
    }

    public function analyze(array $input, array $categoryToDepartment): array
    {
        $response = $this->client()->post('/ai/analyze', [
            'title' => $input['title'],
            'description' => $input['description'],
            'category' => $input['category'] ?? null,
            'impact' => $input['impact'] ?? null,
        ]);

        if ($response->failed()) {
            return $this->fallback->analyze($input, $categoryToDepartment);
        }

        $result = $response->json();
        $result['department'] = $categoryToDepartment[$result['category']] ?? null;

        return $result;
    }

    public function similar(string $text, iterable $complaints, int $limit = 3, ?string $excludeId = null): array
    {
        $response = $this->client()->post('/ai/similar', [
            'text' => $text,
            'limit' => $limit,
            'exclude_id' => $excludeId,
        ]);

        if ($response->failed()) {
            return $this->fallback->similar($text, $complaints, $limit, $excludeId);
        }

        $byId = [];
        foreach ($complaints as $complaint) {
            $byId[$complaint['id']] = $complaint;
        }

        $results = [];
        foreach ($response->json() as $hit) {
            if (isset($byId[$hit['id']])) {
                $results[] = ['complaint' => $byId[$hit['id']], 'score' => round((float) $hit['score'], 2)];
            }
        }

        return $results;
    }

    public function index(array $complaint): void
    {
        rescue(fn () => $this->client()->post('/complaints', $complaint), report: false);
    }

    private function client(): \Illuminate\Http\Client\PendingRequest
    {
        return Http::baseUrl(config('services.ai.url'))
            ->timeout((int) config('services.ai.timeout'))
            ->when(config('services.ai.token'), fn ($http, $token) => $http->withToken($token))
            ->acceptJson();
    }
}
