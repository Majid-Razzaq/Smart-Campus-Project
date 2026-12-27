<?php

namespace App\Services\Ai;

/**
 * Contract for the complaint AI.
 *
 * Today: KeywordAiAnalyzer (pure PHP keyword scoring + bag-of-words cosine).
 * Future: FlaskAiAnalyzer calling the Python service (Scikit-learn classifier,
 * Sentence Transformers embeddings, ChromaDB similarity). Swap via AI_DRIVER.
 */
interface AiAnalyzer
{
    /**
     * Classify a complaint.
     *
     * @param  array{title: string, description: string, category: ?string, impact: ?string}  $input
     * @param  array<string, ?string>  $categoryToDepartment  category id => department id
     * @return array{category: string, priority: string, department: ?string, confidence: float,
     *               keywords: list<string>, matched: array<string, list<string>>,
     *               urgent: list<string>, scores: array<string, float>}
     */
    public function analyze(array $input, array $categoryToDepartment): array;

    /**
     * Find similar past complaints.
     *
     * @param  iterable<array{id: string, title: string, description: string}>  $complaints
     * @return list<array{complaint: array, score: float}>
     */
    public function similar(string $text, iterable $complaints, int $limit = 3, ?string $excludeId = null): array;

    /**
     * Register a stored complaint with the AI backend (vector index).
     * Must never throw: indexing failures may not break complaint submission.
     *
     * @param  array{id: string, text: string, category: string, priority: string}  $complaint
     */
    public function index(array $complaint): void;
}
