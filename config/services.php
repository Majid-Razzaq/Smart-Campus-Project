<?php

return [

    /*
     | Python AI service (Flask) — future integration.
     |
     | The frontend and this backend are already structured for it:
     | App\Services\Ai\AiAnalyzer is the contract, and AppServiceProvider
     | binds it to FlaskAiAnalyzer when AI_DRIVER=flask. Until the Flask
     | service exists, the keyword analyzer keeps the product functional.
     */
    'ai' => [
        'driver' => env('AI_DRIVER', 'keyword'), // keyword | flask
        'url' => env('AI_SERVICE_URL', 'http://127.0.0.1:5000'),
        'timeout' => env('AI_SERVICE_TIMEOUT', 10),
        'token' => env('AI_SERVICE_TOKEN'),
    ],

];
