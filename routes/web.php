<?php

use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\BriefController;
use App\Http\Controllers\Api\ContractController;
use App\Http\Controllers\Api\DeliverableController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\OfferController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\RoomController;
use App\Http\Controllers\Api\TaskAttachmentController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Auth\AuthController;
use Illuminate\Support\Facades\Route;

$uuidV4Pattern = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}';

Route::redirect('/', '/login')->name('home');

Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:20,1')
    ->name('login.store');
Route::post('/register', [AuthController::class, 'register'])
    ->middleware('throttle:10,1')
    ->name('register.store');
Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

Route::middleware('auth')->group(function () use ($uuidV4Pattern): void {
    Route::inertia('/dashboard', 'dashboard')->name('dashboard');
    Route::inertia('/proyek', 'projects')->name('projects');
    Route::inertia('/proyek/{projectId}', 'project')
        ->where('projectId', $uuidV4Pattern)
        ->name('project');
    Route::inertia('/asisten/{briefId?}', 'assistant')
        ->where('briefId', $uuidV4Pattern)
        ->name('assistant');
    Route::inertia('/room/{roomId}', 'room')
        ->where('roomId', $uuidV4Pattern)
        ->name('room');
});

Route::prefix('api')->name('api.')->group(function () use ($uuidV4Pattern): void {
    Route::get('/me', [AuthController::class, 'me'])->name('me');
    Route::get('/users', [UserController::class, 'index'])->name('users.index');

    Route::middleware('auth')->group(function () use ($uuidV4Pattern): void {
        Route::get('/freelancers', [UserController::class, 'freelancers'])->name('freelancers.index');

        // Briefs & Candidates
        Route::get('/briefs', [BriefController::class, 'index'])->name('briefs.index');
        Route::post('/briefs', [BriefController::class, 'store'])->name('briefs.store');
        Route::get('/briefs/{brief}', [BriefController::class, 'show'])
            ->where('brief', $uuidV4Pattern)
            ->name('briefs.show');
        Route::patch('/briefs/{brief}', [BriefController::class, 'update'])
            ->where('brief', $uuidV4Pattern)
            ->name('briefs.update');
        Route::post('/briefs/{brief}/finalize', [BriefController::class, 'finalize'])
            ->where('brief', $uuidV4Pattern)
            ->name('briefs.finalize');
        Route::get('/briefs/{brief}/candidates', [BriefController::class, 'candidates'])
            ->where('brief', $uuidV4Pattern)
            ->name('briefs.candidates');
        Route::post('/candidates/{candidate}/select', [BriefController::class, 'selectCandidate'])
            ->where('candidate', $uuidV4Pattern)
            ->name('candidates.select');

        // Offers
        Route::get('/offers', [OfferController::class, 'index'])->name('offers.index');
        Route::post('/offers', [OfferController::class, 'store'])->name('offers.store');
        Route::post('/offers/{offer}/accept', [OfferController::class, 'accept'])
            ->where('offer', $uuidV4Pattern)
            ->name('offers.accept');
        Route::post('/offers/{offer}/reject', [OfferController::class, 'reject'])
            ->where('offer', $uuidV4Pattern)
            ->name('offers.reject');

        // Projects
        Route::get('/projects', [ProjectController::class, 'index'])->name('projects.index');
        Route::get('/projects/{project}', [ProjectController::class, 'show'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.show');

        // Rooms & Messages
        Route::get('/rooms', [RoomController::class, 'index'])->name('rooms.index');
        Route::get('/rooms/{room}', [RoomController::class, 'show'])
            ->where('room', $uuidV4Pattern)
            ->name('rooms.show');
        Route::post('/rooms/{room}/read', [RoomController::class, 'markRead'])
            ->where('room', $uuidV4Pattern)
            ->name('rooms.read');
        Route::get('/messages', [MessageController::class, 'index'])->name('messages.index');
        Route::post('/messages', [MessageController::class, 'store'])->name('messages.store');

        // Contracts
        Route::get('/contracts', [ContractController::class, 'index'])->name('contracts.index');
        Route::get('/rooms/{room}/contract', [ContractController::class, 'showByRoom'])
            ->where('room', $uuidV4Pattern)
            ->name('rooms.contract');
        Route::post('/contracts/{contract}/approve', [ContractController::class, 'approve'])
            ->where('contract', $uuidV4Pattern)
            ->name('contracts.approve');
        Route::post('/contracts/{contract}/pay-dp', [ContractController::class, 'payDp'])
            ->where('contract', $uuidV4Pattern)
            ->name('contracts.pay-dp');

        // Kanban Tasks & Attachments
        Route::get('/projects/{project}/tasks', [TaskController::class, 'index'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.tasks.index');
        Route::post('/projects/{project}/tasks', [TaskController::class, 'store'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.tasks.store');
        Route::patch('/tasks/{task}', [TaskController::class, 'update'])
            ->where('task', $uuidV4Pattern)
            ->name('tasks.update');
        Route::patch('/tasks/{task}/move', [TaskController::class, 'move'])
            ->where('task', $uuidV4Pattern)
            ->name('tasks.move');
        Route::patch('/tasks/{task}/checklist/{item}', [TaskController::class, 'toggleChecklist'])
            ->where(['task' => $uuidV4Pattern, 'item' => $uuidV4Pattern])
            ->name('tasks.checklist.toggle');
        Route::delete('/tasks/{task}', [TaskController::class, 'destroy'])
            ->where('task', $uuidV4Pattern)
            ->name('tasks.destroy');
        Route::post('/tasks/{task}/attachments', [TaskAttachmentController::class, 'store'])
            ->where('task', $uuidV4Pattern)
            ->name('tasks.attachments.store');
        Route::delete('/attachments/{attachment}', [TaskAttachmentController::class, 'destroy'])
            ->where('attachment', $uuidV4Pattern)
            ->name('attachments.destroy');
        Route::get('/attachments/{attachment}/download', [TaskAttachmentController::class, 'download'])
            ->where('attachment', $uuidV4Pattern)
            ->name('attachments.download');

        // Deliverables
        Route::get('/projects/{project}/deliverables', [DeliverableController::class, 'index'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.deliverables.index');
        Route::post('/projects/{project}/deliverables', [DeliverableController::class, 'store'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.deliverables.store');
        Route::post('/deliverables/{deliverable}/approve', [DeliverableController::class, 'approve'])
            ->where('deliverable', $uuidV4Pattern)
            ->name('deliverables.approve');
        Route::post('/deliverables/{deliverable}/revision', [DeliverableController::class, 'requestRevision'])
            ->where('deliverable', $uuidV4Pattern)
            ->name('deliverables.revision');
        Route::get('/deliverables/{deliverable}/download', [DeliverableController::class, 'download'])
            ->where('deliverable', $uuidV4Pattern)
            ->name('deliverables.download');

        // Escrow Payments
        Route::get('/projects/{project}/payment', [PaymentController::class, 'show'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.payment.show');
        Route::post('/projects/{project}/payment/dp', [PaymentController::class, 'payDp'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.payment.dp');
        Route::post('/projects/{project}/payment/final', [PaymentController::class, 'payFinal'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.payment.final');
        Route::get('/projects/{project}/payment/transactions', [PaymentController::class, 'transactions'])
            ->where('project', $uuidV4Pattern)
            ->name('projects.payment.transactions');

        // AI Endpoints (NVIDIA NIM + Tool Calling)
        Route::prefix('ai')->name('ai.')->middleware('throttle:30,1')->group(function () use ($uuidV4Pattern): void {
            Route::post('/briefs/{brief}/chat', [AiController::class, 'chat'])
                ->where('brief', $uuidV4Pattern)
                ->name('briefs.chat');
            Route::post('/briefs/{brief}/draft', [AiController::class, 'updateBriefDraft'])
                ->where('brief', $uuidV4Pattern)
                ->name('briefs.draft');
            Route::post('/briefs/{brief}/recommend-freelancers', [AiController::class, 'recommendFreelancers'])
                ->where('brief', $uuidV4Pattern)
                ->name('briefs.recommend-freelancers');
            Route::post('/offers/send', [AiController::class, 'sendOffer'])
                ->name('offers.send');
            Route::post('/projects/{project}/board-recommendation', [AiController::class, 'recommendBoardTasks'])
                ->where('project', $uuidV4Pattern)
                ->name('projects.board-recommendation');
        });
    });
});
