<?php

namespace App\Providers;

use App\Services\Ai\AiAnalyzer;
use App\Services\Ai\FlaskAiAnalyzer;
use App\Services\Ai\KeywordAiAnalyzer;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(AiAnalyzer::class, function ($app) {
            return config('services.ai.driver') === 'flask'
                ? $app->make(FlaskAiAnalyzer::class)
                : $app->make(KeywordAiAnalyzer::class);
        });
    }

    public function boot(): void
    {
        if (app()->environment('production')) {
            \Illuminate\Support\Facades\URL::forceScheme('https');
        }
    }
}
