<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brief;
use App\Models\Candidate;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class BriefController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Brief::query()->orderByDesc('updated_at');

        if ($user->isClient()) {
            $query->where('client_id', $user->id);
        } else {
            $query->whereHas('offers', fn ($q) => $q->where('freelancer_id', $user->id))
                ->orWhereIn('id', function ($sub) use ($user): void {
                    $sub->select('brief_id')
                        ->from('projects')
                        ->where('freelancer_id', $user->id)
                        ->whereNotNull('brief_id');
                });
        }

        return response()->json(
            $query->get()->map(fn (Brief $brief): array => $brief->toFrontendArray())->values(),
        );
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Brief::class);

        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:160'],
            'category' => ['nullable', 'string', 'max:80'],
            'summary' => ['nullable', 'string', 'max:4000'],
        ]);

        $brief = Brief::query()->create([
            'client_id' => $user->id,
            'title' => trim((string) ($validated['title'] ?? '')) ?: 'Brief Proyek Baru',
            'category' => trim((string) ($validated['category'] ?? '')) ?: 'Umum',
            'status' => Brief::STATUS_DRAFT,
            'summary' => isset($validated['summary']) ? trim((string) $validated['summary']) : null,
        ]);

        return response()->json($brief->toFrontendArray(), 201);
    }

    public function show(Request $request, Brief $brief): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $hasFreelancerProject = $user->isFreelancer() && $brief->offers()->where('freelancer_id', $user->id)->exists();
        if (! $hasFreelancerProject) {
            Gate::authorize('view', $brief);
        }

        return response()->json($brief->toFrontendArray());
    }

    public function update(Request $request, Brief $brief): JsonResponse
    {
        Gate::authorize('update', $brief);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:160'],
            'category' => ['sometimes', 'string', 'max:80'],
            'draft' => ['sometimes', 'array'],
            'draft.summary' => ['nullable', 'string', 'max:4000'],
            'draft.scope' => ['nullable', 'string', 'max:4000'],
            'draft.outOfScope' => ['nullable', 'string', 'max:4000'],
            'draft.audience' => ['nullable', 'string', 'max:4000'],
            'draft.estimate' => ['nullable', 'string', 'max:4000'],
            'draft.deliverables' => ['nullable', 'string', 'max:4000'],
            'draft.assets' => ['nullable', 'string', 'max:4000'],
        ]);

        if (array_key_exists('title', $validated)) {
            $brief->title = trim((string) $validated['title']);
        }

        if (array_key_exists('category', $validated)) {
            $brief->category = trim((string) $validated['category']);
        }

        if (isset($validated['draft']) && is_array($validated['draft'])) {
            foreach (Brief::DRAFT_FIELD_MAP as $camel => $column) {
                if (array_key_exists($camel, $validated['draft'])) {
                    $value = $validated['draft'][$camel];
                    $brief->setAttribute($column, is_string($value) && trim($value) !== '' ? trim($value) : null);
                }
            }
        }

        $brief->save();

        return response()->json($brief->toFrontendArray());
    }

    public function finalize(Request $request, Brief $brief): JsonResponse
    {
        Gate::authorize('update', $brief);

        if ($brief->filledDraftCount() < 7) {
            return response()->json([
                'message' => 'Seluruh 7 bagian draft brief harus diisi sebelum finalisasi.',
            ], 422);
        }

        $brief->status = Brief::STATUS_FINALIZED;
        $brief->finalized_at = now();
        $brief->save();

        return response()->json($brief->toFrontendArray());
    }

    public function candidates(Brief $brief): JsonResponse
    {
        Gate::authorize('view', $brief);

        $candidates = $brief->candidates()
            ->orderByDesc('match_percentage')
            ->get()
            ->map(fn (Candidate $candidate): array => $candidate->toFrontendArray())
            ->values();

        return response()->json($candidates);
    }

    public function selectCandidate(Candidate $candidate): JsonResponse
    {
        $brief = $candidate->brief;
        Gate::authorize('update', $brief);

        DB::transaction(function () use ($candidate): void {
            Candidate::query()
                ->where('brief_id', $candidate->brief_id)
                ->update(['status' => Candidate::STATUS_AVAILABLE]);

            $candidate->status = Candidate::STATUS_SELECTED;
            $candidate->save();
        });

        return response()->json(($candidate->fresh() ?? $candidate)->toFrontendArray());
    }
}
