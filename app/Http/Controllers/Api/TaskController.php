<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KanbanTask;
use App\Models\Project;
use App\Models\TaskActivity;
use App\Models\TaskAttachment;
use App\Models\TaskChecklistItem;
use App\Models\TaskLink;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(Project $project): JsonResponse
    {
        Gate::authorize('view', $project);

        $tasks = $project->tasks()
            ->with(['checklistItems', 'links', 'attachments', 'activities'])
            ->orderBy('created_at')
            ->get()
            ->map(fn (KanbanTask $task): array => $task->toFrontendArray())
            ->values();

        return response()->json($tasks);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        Gate::authorize('editBoard', $project);

        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:5000'],
            'status' => ['required', Rule::in(KanbanTask::STATUSES)],
            'priority' => ['required', Rule::in(KanbanTask::PRIORITIES)],
            'dueDate' => ['nullable', 'date', 'before_or_equal:'.$project->deadline->format('Y-m-d')],
            'labels' => ['sometimes', 'array'],
            'labels.*' => ['string', 'max:60'],
            'checklist' => ['sometimes', 'array'],
            'checklist.*.text' => ['nullable', 'string', 'max:255'],
            'checklist.*.done' => ['sometimes', 'boolean'],
            'links' => ['sometimes', 'array'],
            'links.*.title' => ['nullable', 'string', 'max:120'],
            'links.*.url' => ['nullable', 'string', 'max:2048'],
            'attachments' => ['sometimes', 'array'],
            'attachments.*.name' => ['required', 'string', 'max:255'],
            'attachments.*.kind' => ['required', Rule::in([TaskAttachment::KIND_IMAGE, TaskAttachment::KIND_PDF, TaskAttachment::KIND_ARCHIVE])],
            'attachments.*.size' => ['required', 'integer', 'min:0'],
            'attachments.*.url' => ['nullable', 'string', 'max:2048'],
        ], [
            'dueDate.before_or_equal' => 'Tenggat tugas tidak boleh melewati tenggat proyek.',
        ]);

        /** @var KanbanTask $task */
        $task = DB::transaction(function () use ($validated, $project, $user): KanbanTask {
            /** @var list<string> $labels */
            $labels = is_array($validated['labels'] ?? null) ? array_values($validated['labels']) : [];

            $task = KanbanTask::query()->create([
                'project_id' => $project->id,
                'assignee_id' => $project->freelancer_id,
                'code' => KanbanTask::nextCodeForProject($project->id),
                'title' => trim((string) $validated['title']),
                'description' => trim((string) ($validated['description'] ?? '')),
                'status' => (string) $validated['status'],
                'priority' => (string) $validated['priority'],
                'due_date' => isset($validated['dueDate']) && $validated['dueDate'] !== '' ? (string) $validated['dueDate'] : null,
                'labels' => $labels,
                'revision_number' => null,
                'revision_resolved' => false,
            ]);

            if (isset($validated['checklist']) && is_array($validated['checklist'])) {
                foreach (array_values($validated['checklist']) as $position => $item) {
                    TaskChecklistItem::query()->create([
                        'task_id' => $task->id,
                        'text' => (string) ($item['text'] ?? ''),
                        'done' => (bool) ($item['done'] ?? false),
                        'position' => $position,
                    ]);
                }
            }

            if (isset($validated['links']) && is_array($validated['links'])) {
                foreach ($validated['links'] as $link) {
                    TaskLink::query()->create([
                        'task_id' => $task->id,
                        'title' => (string) ($link['title'] ?? ''),
                        'url' => (string) ($link['url'] ?? ''),
                    ]);
                }
            }

            if (isset($validated['attachments']) && is_array($validated['attachments'])) {
                foreach ($validated['attachments'] as $attachment) {
                    TaskAttachment::query()->create([
                        'task_id' => $task->id,
                        'name' => (string) $attachment['name'],
                        'kind' => (string) $attachment['kind'],
                        'size' => (int) $attachment['size'],
                        'disk' => 'local',
                        'path' => null,
                        'url' => isset($attachment['url']) ? (string) $attachment['url'] : null,
                    ]);
                }
            }

            TaskActivity::query()->create([
                'task_id' => $task->id,
                'actor_id' => $user->id,
                'action' => 'membuat tugas',
                'created_at' => now(),
            ]);

            return $task;
        });

        return response()->json($task->toFrontendArray(), 201);
    }

    public function update(Request $request, KanbanTask $task): JsonResponse
    {
        Gate::authorize('update', $task);

        /** @var User $user */
        $user = $request->user();
        $project = $task->project;

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'status' => ['sometimes', Rule::in(KanbanTask::STATUSES)],
            'priority' => ['sometimes', Rule::in(KanbanTask::PRIORITIES)],
            'dueDate' => ['sometimes', 'nullable', 'date', 'before_or_equal:'.$project->deadline->format('Y-m-d')],
            'labels' => ['sometimes', 'array'],
            'labels.*' => ['string', 'max:60'],
            'checklist' => ['sometimes', 'array'],
            'checklist.*.id' => ['nullable', 'uuid'],
            'checklist.*.text' => ['nullable', 'string', 'max:255'],
            'checklist.*.done' => ['sometimes', 'boolean'],
            'links' => ['sometimes', 'array'],
            'links.*.id' => ['nullable', 'uuid'],
            'links.*.title' => ['nullable', 'string', 'max:120'],
            'links.*.url' => ['nullable', 'string', 'max:2048'],
            'revisionNumber' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'revisionResolved' => ['sometimes', 'boolean'],
        ], [
            'dueDate.before_or_equal' => 'Tenggat tugas tidak boleh melewati tenggat proyek.',
        ]);

        /** @var KanbanTask $updated */
        $updated = DB::transaction(function () use ($validated, $task, $user): KanbanTask {
            $previousStatus = $task->status;

            if (array_key_exists('title', $validated)) {
                $task->title = trim((string) $validated['title']);
            }
            if (array_key_exists('description', $validated)) {
                $task->description = trim((string) ($validated['description'] ?? ''));
            }
            if (array_key_exists('status', $validated)) {
                $task->status = (string) $validated['status'];
            }
            if (array_key_exists('priority', $validated)) {
                $task->priority = (string) $validated['priority'];
            }
            if (array_key_exists('dueDate', $validated)) {
                $dueDate = $validated['dueDate'];
                $task->due_date = is_string($dueDate) && $dueDate !== '' ? Carbon::parse($dueDate) : null;
            }
            if (array_key_exists('labels', $validated) && is_array($validated['labels'])) {
                $task->labels = array_values($validated['labels']);
            }
            if (array_key_exists('revisionNumber', $validated)) {
                $task->revision_number = $validated['revisionNumber'] !== null ? (int) $validated['revisionNumber'] : null;
            }
            if (array_key_exists('revisionResolved', $validated)) {
                $task->revision_resolved = (bool) $validated['revisionResolved'];
            }

            $task->save();

            if (array_key_exists('checklist', $validated) && is_array($validated['checklist'])) {
                $task->checklistItems()->delete();
                foreach (array_values($validated['checklist']) as $position => $item) {
                    TaskChecklistItem::query()->create([
                        'task_id' => $task->id,
                        'text' => (string) ($item['text'] ?? ''),
                        'done' => (bool) ($item['done'] ?? false),
                        'position' => $position,
                    ]);
                }
            }

            if (array_key_exists('links', $validated) && is_array($validated['links'])) {
                $task->links()->delete();
                foreach ($validated['links'] as $link) {
                    TaskLink::query()->create([
                        'task_id' => $task->id,
                        'title' => (string) ($link['title'] ?? ''),
                        'url' => (string) ($link['url'] ?? ''),
                    ]);
                }
            }

            if ($task->status !== $previousStatus) {
                TaskActivity::query()->create([
                    'task_id' => $task->id,
                    'actor_id' => $user->id,
                    'action' => 'memindahkan ke '.$task->status,
                    'created_at' => now(),
                ]);
            }

            return $task->fresh(['checklistItems', 'links', 'attachments', 'activities']) ?? $task;
        });

        return response()->json($updated->toFrontendArray());
    }

    public function move(Request $request, KanbanTask $task): JsonResponse
    {
        $request->validate([
            'status' => ['required', Rule::in(KanbanTask::STATUSES)],
        ]);

        return $this->update($request, $task);
    }

    public function toggleChecklist(Request $request, KanbanTask $task, TaskChecklistItem $item): JsonResponse
    {
        Gate::authorize('update', $task);

        if ($item->task_id !== $task->id) {
            abort(404);
        }

        $validated = $request->validate([
            'done' => ['required', 'boolean'],
        ]);

        $item->done = (bool) $validated['done'];
        $item->save();

        return response()->json(($task->fresh(['checklistItems', 'links', 'attachments', 'activities']) ?? $task)->toFrontendArray());
    }

    public function destroy(KanbanTask $task): JsonResponse
    {
        Gate::authorize('delete', $task);

        $task->delete();

        return response()->json(['ok' => true]);
    }
}
