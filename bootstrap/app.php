<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Unauthenticated page requests go to the matching portal's login page.
        $middleware->redirectGuestsTo(fn (Request $request) => $request->is('admin/*')
            ? '/admin/login'
            : '/student/login');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
