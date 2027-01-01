<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Deliverable;
use App\Models\KanbanTask;
use App\Models\Project;
use App\Models\TaskActivity;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DeliverableController extends Controller
{
    public function index(Project $project): JsonResponse
    {
        Gate::authorize('view', $project);

        $deliverables = $project->deliverables()
            ->latest('created_at')
            ->get()
            ->map(fn (Deliverable $deliverable): array => $deliverable->toFrontendArray())
            ->values();

        return response()->json($deliverables);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        Gate::authorize('uploadDeliverable', $project);

        $validated = $request->validate([
            'kind' => ['required', Rule::in([Deliverable::KIND_PREVIEW, Deliverable::KIND_FINAL])],
            'title' => ['nullable', 'string', 'max:160'],
            'file' => ['required', 'file', 'max:51200'],
        ]);

        /** @var UploadedFile $file */
        $file = $request->file('file');
        $kind = (string) $validated['kind'];
        $storedPath = $file->store('deliverables/'.$project->id, 'local');

        if (! is_string($storedPath)) {
            return response()->json(['message' => 'Gagal menyimpan file deliverable.'], 500);
        }

        /** @var Deliverable $deliverable */
        $deliverable = DB::transaction(function () use ($validated, $project, $file, $kind, $storedPath): Deliverable {
            $version = null;
            $status = null;

            if ($kind === Deliverable::KIND_PREVIEW) {
                $existingCount = $project->deliverables()
                    ->where('kind', Deliverable::KIND_PREVIEW)
                    ->count();
                $version = 'V'.($existingCount + 1);
                $status = Deliverable::STATUS_WAITING_REVIEW;
                $project->status = Project::STATUS_WAITING_REVIEW;
                $project->save();
            } else {
                $payment = $project->payment;
                if ($payment === null || ! $payment->isPaidOff()) {
                    $project->status = Project::STATUS_WAITING_FINAL;
                    $project->save();
                }
            }

            return Deliverable::query()->create([
                'project_id' => $project->id,
                'kind' => $kind,
                'version' => $version,
                'title' => trim((string) ($validated['title'] ?? '')) ?: $project->title,
                'file_name' => $file->getClientOriginalName(),
                'disk' => 'local',
                'file_path' => $storedPath,
                'file_url' => null,
                'status' => $status,
            ]);
        });

        return response()->json($deliverable->toFrontendArray(), 201);
    }

    public function approve(Deliverable $deliverable): JsonResponse
    {
        Gate::authorize('review', $deliverable);

        $project = $deliverable->project;

        DB::transaction(function () use ($deliverable, $project): void {
            $deliverable->status = Deliverable::STATUS_APPROVED;
            $deliverable->save();

            $payment = $project->payment;
            if ($payment !== null && $payment->isPaidOff()) {
                $project->status = Project::STATUS_COMPLETED;
            } else {
                $project->status = Project::STATUS_WAITING_FINAL;
            }
            $project->save();
        });

        return response()->json([
            'deliverable' => ($deliverable->fresh() ?? $deliverable)->toFrontendArray(),
            'project' => ($project->fresh() ?? $project)->toFrontendArray(),
        ]);
    }

    public function requestRevision(Request $request, Deliverable $deliverable): JsonResponse
    {
        Gate::authorize('review', $deliverable);

        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'note' => ['required', 'string', 'max:2000'],
        ]);

        $project = $deliverable->project;

        /** @var array{deliverable: Deliverable, task: KanbanTask, extraFeeApplies: bool, extraFeeAmount: int} $result */
        $result = DB::transaction(function () use ($validated, $deliverable, $project, $user): array {
            $deliverable->revision_note = trim((string) $validated['note']);
            $deliverable->save();

            $latestRevision = (int) ($project->tasks()->max('revision_number') ?? 0);
            $nextRevision = $latestRevision + 1;

            $task = KanbanTask::query()->create([
                'project_id' => $project->id,
                'assignee_id' => $project->freelancer_id,
                'code' => KanbanTask::nextCodeForProject($project->id),
                'title' => sprintf('Revisi #%d - %s', $nextRevision, $deliverable->version ?? 'Preview'),
                'description' => trim((string) $validated['note']),
                'status' => KanbanTask::STATUS_TODO,
                'priority' => KanbanTask::PRIORITY_HIGH,
                'due_date' => $project->deadline->format('Y-m-d'),
                'labels' => ['Revisi'],
                'revision_number' => $nextRevision,
                'revision_resolved' => false,
            ]);

            TaskActivity::query()->create([
                'task_id' => $task->id,
                'actor_id' => $user->id,
                'action' => 'meminta revisi #'.$nextRevision,
                'created_at' => now(),
            ]);

            $project->status = Project::STATUS_REVISION;
            $project->save();

            $contract = $project->contract;
            $maxRevisions = $contract !== null ? $contract->max_revisions : 2;
            $extraFeeApplies = $nextRevision > $maxRevisions;
            $extraFeeAmount = $extraFeeApplies && $contract !== null ? $contract->additional_revision_fee : 0;

            return [
                'deliverable' => $deliverable,
                'task' => $task,
                'extraFeeApplies' => $extraFeeApplies,
                'extraFeeAmount' => $extraFeeAmount,
            ];
        });

        return response()->json([
            'deliverable' => $result['deliverable']->toFrontendArray(),
            'task' => $result['task']->toFrontendArray(),
            'project' => ($project->fresh() ?? $project)->toFrontendArray(),
            'extraFeeApplies' => $result['extraFeeApplies'],
            'extraFeeAmount' => $result['extraFeeAmount'],
        ]);
    }

    public function download(Deliverable $deliverable): StreamedResponse|JsonResponse
    {
        if (Gate::denies('download', $deliverable)) {
            $message = $deliverable->kind === Deliverable::KIND_FINAL
                ? 'File final terkunci. Selesaikan pelunasan proyek terlebih dahulu.'
                : 'Anda tidak memiliki akses untuk mengunduh file ini.';

            return response()->json(['message' => $message], 403);
        }

        if ($deliverable->file_path === null || ! Storage::disk($deliverable->disk)->exists($deliverable->file_path)) {
            return response()->json([
                'message' => 'File deliverable belum tersedia di penyimpanan server.',
            ], 404);
        }

        return Storage::disk($deliverable->disk)->download($deliverable->file_path, $deliverable->file_name);
    }
}
