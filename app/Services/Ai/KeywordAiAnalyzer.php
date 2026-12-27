<?php

namespace App\Services\Ai;

/**
 * PHP port of the prototype's keyword classifier (assets/js/api.js), so the
 * application works end to end before the Python AI service exists. Results
 * are deterministic and match the frontend demo behaviour.
 */
class KeywordAiAnalyzer implements AiAnalyzer
{
    private const PRIORITIES = ['low', 'medium', 'high', 'critical'];

    private const STOP_WORDS = 'the and for are was were been with from that this have has had not but its into out our your their there they them also very only just than then when what which while who will would should could can cannot about after before during since still near over under more most some any each every few other same such both all again here how why where students student please';

    private const DICTIONARY = [
        'it' => 'wifi wi-fi internet network lms portal projector hdmi vga computer login dns router printer multimedia signal connect disconnect laptop software online campusnet email',
        'electrical' => 'light tube bulb switch switchboard socket outlet power spark wiring wire electric electrical voltage fan ups generator breaker choke charge',
        'maintenance' => 'door lock ceiling tile wall paint window repair conditioner roof crack hinge stair renovation cooling',
        'lab' => 'lab laboratory oscilloscope microscope fume hood equipment instrument chemical experiment probe calibrat apparatus multimeter lens objective',
        'furniture' => 'chair desk table bench whiteboard board cupboard shelf seat armrest furniture wobbly',
        'plumbing' => 'water leak leakage tap pipe sink drain cooler washroom toilet flush drip dripping blocked flood',
        'cleaning' => 'clean cleaned dirty garbage trash bin dust dusty smell hygiene soap sweep waste mess overflow debris',
        'security' => 'security guard cctv camera theft stolen unidentified stranger emergency exit harass unsafe gate intruder',
        'other' => 'notice seating schedule request suggestion dog stray timing hours',
    ];

    private const URGENT_PREFIXES = ['spark', 'fire', 'smoke', 'burn', 'fume', 'shock', 'flood', 'injur', 'unsafe', 'stolen', 'theft', 'intruder', 'unidentified', 'emergency', 'danger', 'risk', 'slipp', 'gas'];

    public function analyze(array $input, array $categoryToDepartment): array
    {
        $tokens = $this->tokenize(($input['title'] ?? '').' '.($input['description'] ?? ''));

        $matched = [];
        $scores = [];
        foreach (self::DICTIONARY as $category => $words) {
            $stems = array_flip(array_map($this->stem(...), explode(' ', $words)));
            $hits = [];
            foreach ($tokens as $token) {
                if (isset($stems[$token['stem']])) {
                    $hits[$token['raw']] = true;
                }
            }
            $matched[$category] = array_keys($hits);
            $scores[$category] = count($hits) + ($category === ($input['category'] ?? null) ? 1.5 : 0);
        }

        arsort($scores);
        $top = array_key_first($scores);
        $topScore = $scores[$top];
        $category = $topScore > 0 ? $top : ($input['category'] ?? 'other');
        $total = array_sum($scores);
        $confidence = min(0.97, round(
            0.55 + 0.32 * ($topScore / ($total + 1)) + min(0.1, count($matched[$category] ?? []) * 0.025),
            2
        ));

        $urgent = [];
        foreach ($tokens as $token) {
            foreach (self::URGENT_PREFIXES as $prefix) {
                if (str_starts_with($token['raw'], $prefix)) {
                    $urgent[$token['raw']] = true;
                    break;
                }
            }
        }
        $urgent = array_keys($urgent);

        $level = ['individual' => 0, 'group' => 1, 'safety' => 2][$input['impact'] ?? ''] ?? 0;
        if ($urgent !== []) {
            $level = ($input['impact'] ?? '') === 'safety' ? 3 : max($level + 1, 2);
        } elseif ($level === 0) {
            foreach ($tokens as $token) {
                if (preg_match('/^(exam|lecture|quiz|class)/', $token['raw'])) {
                    $level = 1;
                    break;
                }
            }
        }

        return [
            'category' => $category,
            'priority' => self::PRIORITIES[min($level, 3)],
            'department' => $categoryToDepartment[$category] ?? null,
            'confidence' => $confidence,
            'keywords' => $matched[$category] ?? [],
            'matched' => $matched,
            'urgent' => $urgent,
            'scores' => $scores,
        ];
    }

    public function similar(string $text, iterable $complaints, int $limit = 3, ?string $excludeId = null): array
    {
        $query = $this->vector($this->tokenize($text));

        $results = [];
        foreach ($complaints as $complaint) {
            if ($complaint['id'] === $excludeId) {
                continue;
            }
            $score = $this->cosine($query, $this->vector($this->tokenize($complaint['title'].' '.$complaint['description'])));
            if ($score > 0.12) {
                $results[] = ['complaint' => $complaint, 'score' => round($score, 2)];
            }
        }

        usort($results, fn ($a, $b) => $b['score'] <=> $a['score']);

        $seenTitles = [];
        $unique = [];
        foreach ($results as $result) {
            $title = $result['complaint']['title'];
            if (isset($seenTitles[$title])) {
                continue;
            }
            $seenTitles[$title] = true;
            $unique[] = $result;
            if (count($unique) >= $limit) {
                break;
            }
        }

        return $unique;
    }

    public function index(array $complaint): void
    {
        // keyword driver searches the database directly; nothing to index
    }

    /** @return list<array{raw: string, stem: string}> */
    private function tokenize(string $text): array
    {
        static $stop = null;
        $stop ??= array_flip(explode(' ', self::STOP_WORDS));

        $clean = preg_replace('/[^a-z0-9\s-]/', ' ', strtolower($text));
        $tokens = [];
        foreach (preg_split('/\s+/', $clean, flags: PREG_SPLIT_NO_EMPTY) as $word) {
            if (strlen($word) > 2 && ! isset($stop[$word])) {
                $tokens[] = ['raw' => $word, 'stem' => $this->stem($word)];
            }
        }

        return $tokens;
    }

    private function stem(string $word): string
    {
        if (strlen($word) <= 3) {
            return $word;
        }

        return preg_replace('/([^s])s$/', '$1', preg_replace('/(ing|ed)$/', '', $word));
    }

    /** @return array<string, int> */
    private function vector(array $tokens): array
    {
        $vector = [];
        foreach ($tokens as $token) {
            $vector[$token['stem']] = ($vector[$token['stem']] ?? 0) + 1;
        }

        return $vector;
    }

    private function cosine(array $a, array $b): float
    {
        $dot = 0;
        $normA = 0;
        $normB = 0;
        foreach ($a as $stem => $count) {
            $normA += $count * $count;
            if (isset($b[$stem])) {
                $dot += $count * $b[$stem];
            }
        }
        foreach ($b as $count) {
            $normB += $count * $count;
        }

        return ($normA && $normB) ? $dot / sqrt($normA * $normB) : 0.0;
    }
}
