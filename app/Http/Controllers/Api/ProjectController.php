<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Project::query()->with('tasks:id,project_id,status');

        if ($user->isClient()) {
            $query->where('client_id', $user->id);
        } else {
            $query->where('freelancer_id', $user->id);
        }

        if ($request->filled('category')) {
            $query->where('category', (string) $request->query('category'));
        }

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        $sortBy = (string) $request->query('sortBy', 'deadline');
        if ($sortBy === 'title') {
            $query->orderBy('title');
        } else {
            $query->orderBy('deadline');
        }

        return response()->json(
            $query->get()->map(fn (Project $project): array => $project->toFrontendArray())->values(),
        );
    }

    public function show(Project $project): JsonResponse
    {
        Gate::authorize('view', $project);

        $project->load('tasks:id,project_id,status');

        return response()->json($project->toFrontendArray());
    }
}
