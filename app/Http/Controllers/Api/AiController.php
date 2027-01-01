<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brief;
use App\Models\Project;
use App\Models\User;
use App\Services\Ai\AiToolExecutor;
use App\Services\Ai\AssistantAiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AiController extends Controller
{
    public function __construct(
        private readonly AssistantAiService $assistantAi,
        private readonly AiToolExecutor $toolExecutor,
    ) {}

    public function chat(Request $request, Brief $brief): JsonResponse
    {
        Gate::authorize('update', $brief);

        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
            'candidateId' => ['nullable', 'uuid', 'exists:candidates,id'],
        ]);

        $response = $this->assistantAi->chat(
            $brief,
            $user,
            (string) $validated['message'],
            isset($validated['candidateId']) ? (string) $validated['candidateId'] : null,
        );

        return response()->json($response);
    }

    public function updateBriefDraft(Request $request, Brief $brief): JsonResponse
    {
        Gate::authorize('update', $brief);

        /** @var User $user */
        $user = $request->user();

        $draft = $request->input('draft');
        if (! is_array($draft)) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'INVALID_INPUT',
                    'message' => 'Draft brief harus berupa objek.',
                ],
            ], 422);
        }

        $result = $this->toolExecutor->updateBriefDraft($brief->id, $draft, $user->id);

        return response()->json($result, $result['success'] === true ? 200 : 422);
    }

    public function recommendFreelancers(Request $request, Brief $brief): JsonResponse
    {
        Gate::authorize('view', $brief);

        /** @var User $user */
        $user = $request->user();

        $limit = $request->input('limit', 4);
        if (! is_numeric($limit) || (int) $limit != $limit) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'INVALID_INPUT',
                    'message' => 'Limit harus berupa bilangan bulat 1 sampai 10.',
                ],
            ], 422);
        }

        $result = $this->toolExecutor->recommendFreelancers($brief->id, (int) $limit, $user->id);

        return response()->json($result, $result['success'] === true ? 200 : 422);
    }

    public function sendOffer(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'briefId' => ['required', 'uuid'],
            'freelancerId' => ['required', 'uuid'],
            'title' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:2000'],
            'amount' => ['required', 'integer'],
            'durationDays' => ['required', 'integer'],
            'approvedByClient' => ['required', 'boolean'],
        ]);

        $result = $this->toolExecutor->sendOffer([
            'briefId' => (string) $validated['briefId'],
            'clientId' => $user->id,
            'freelancerId' => (string) $validated['freelancerId'],
            'title' => (string) $validated['title'],
            'description' => (string) $validated['description'],
            'amount' => (int) $validated['amount'],
            'durationDays' => (int) $validated['durationDays'],
            'approvedByClient' => (bool) $validated['approvedByClient'],
        ]);

        $status = 200;
        if ($result['success'] !== true) {
            $code = is_array($result['error'] ?? null) ? ($result['error']['code'] ?? '') : '';
            $status = match ($code) {
                'NOT_FOUND' => 404,
                'FORBIDDEN' => 403,
                default => 422,
            };
        }

        return response()->json($result, $status);
    }

    public function recommendBoardTasks(Project $project): JsonResponse
    {
        Gate::authorize('view', $project);

        return response()->json($this->assistantAi->recommendBoardTasks($project));
    }
}
