
<?php

use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\ComplaintController;
use App\Http\Controllers\Api\DataTablesController;
use App\Http\Controllers\Api\DemoController;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Auth\AdminAuthController;
use App\Http\Controllers\Auth\StudentAuthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Pages
|--------------------------------------------------------------------------
*/

Route::view('/', 'pages.index')->name('home');

Route::view('/student/login', 'pages.student.login')
    ->name('student.login');

Route::view('/student/register', 'pages.student.register')
    ->name('student.register');

Route::view('/admin/login', 'pages.admin.login')
    ->name('admin.login');

/*
|--------------------------------------------------------------------------
| Student Portal
|--------------------------------------------------------------------------
*/

Route::middleware('auth:student')->prefix('student')->name('student.')->group(function (): void {

    foreach (
        [
            'dashboard',
            'report-problem',
            'ai-analysis',
            'complaint-tracking',
            'feedback-history',
            'profile',
        ] as $page
    ) {
        Route::view("/{$page}", "pages.student.{$page}")
            ->name($page);
    }
});

/*
|--------------------------------------------------------------------------
| Admin Portal
|--------------------------------------------------------------------------
*/

Route::middleware('auth:admin')->prefix('admin')->name('admin.')->group(function (): void {

    foreach (
        [
            'dashboard',
            'students',
            'complaints',
            'departments',
            'ai-management',
            'analytics',
            'profile',
        ] as $page
    ) {
        Route::view("/{$page}", "pages.admin.{$page}")
            ->name($page);
    }
});

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

Route::post('/student/login', [StudentAuthController::class, 'login'])
    ->middleware('throttle:10,1')
    ->name('student.login.submit');

Route::post('/student/register', [StudentAuthController::class, 'register'])
    ->middleware('throttle:10,1')
    ->name('student.register.submit');

Route::post('/admin/login', [AdminAuthController::class, 'login'])
    ->middleware('throttle:10,1')
    ->name('admin.login.submit');

Route::post('/logout', [StudentAuthController::class, 'logout'])
    ->name('logout');

Route::post('/forgot-password', [StudentAuthController::class, 'forgotPassword'])
    ->middleware('throttle:5,1')
    ->name('password.email');

/*
|--------------------------------------------------------------------------
| API - Student and Admin
|--------------------------------------------------------------------------
*/

Route::prefix('api')->middleware('auth:student,admin')->group(function (): void {

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/password', [ProfileController::class, 'changePassword']);

    Route::get('/complaints', [ComplaintController::class, 'index']);
    Route::post('/complaints', [ComplaintController::class, 'store']);
    Route::get('/complaints/{complaint}', [ComplaintController::class, 'show']);
    Route::get('/complaints/{complaint}/analysis', [AiController::class, 'analysis']);
    Route::post('/complaints/{complaint}/feedback', [ComplaintController::class, 'feedback']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    Route::post('/demo/reset', DemoController::class);
});

/*
|--------------------------------------------------------------------------
| API - Admin
|--------------------------------------------------------------------------
*/

Route::prefix('api/admin')->middleware('auth:admin')->group(function (): void {

    Route::get('/complaints', [ComplaintController::class, 'adminIndex']);
    Route::patch('/complaints/{complaint}', [ComplaintController::class, 'update']);

    Route::get('/students', [StudentController::class, 'index']);
    Route::post('/students', [StudentController::class, 'store']);
    Route::put('/students/{student}', [StudentController::class, 'update']);
    Route::patch('/students/{student}/status', [StudentController::class, 'setStatus']);

    Route::get('/departments', [DepartmentController::class, 'index']);
    Route::post('/departments', [DepartmentController::class, 'store']);
    Route::put('/departments/{department}', [DepartmentController::class, 'update']);
    Route::patch('/departments/{department}/status', [DepartmentController::class, 'setStatus']);

    Route::post('/ai/similar', [AiController::class, 'similar']);
    Route::post('/ai/predictions/{complaint}/review', [AiController::class, 'review']);
    Route::put('/category-mapping', [AiController::class, 'saveMapping']);

    Route::get('/activity', [ActivityController::class, 'index']);

    Route::get('/datatables/students', [DataTablesController::class, 'students']);
    Route::get('/datatables/complaints', [DataTablesController::class, 'complaints']);
});
