<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KanbanTask;
use App\Models\TaskActivity;
use App\Models\TaskAttachment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TaskAttachmentController extends Controller
{
    public function store(Request $request, KanbanTask $task): JsonResponse
    {
        Gate::authorize('update', $task);

        /** @var User $user */
        $user = $request->user();

        $request->validate([
            'files' => ['required', 'array', 'min:1', 'max:10'],
            'files.*' => ['required', 'file', 'max:20480'],
        ]);

        /** @var list<UploadedFile> $uploadedFiles */
        $uploadedFiles = $request->file('files', []);
        $created = [];

        foreach ($uploadedFiles as $file) {
            $mime = (string) ($file->getMimeType() ?? '');
            $originalName = $file->getClientOriginalName();
            $kind = str_starts_with($mime, 'image/')
                ? TaskAttachment::KIND_IMAGE
                : ($mime === 'application/pdf' || str_ends_with(strtolower($originalName), '.pdf')
                    ? TaskAttachment::KIND_PDF
                    : TaskAttachment::KIND_ARCHIVE);

            $path = $file->store('task-attachments/'.$task->id, 'local');

            if (! is_string($path)) {
                continue;
            }

            $attachment = TaskAttachment::query()->create([
                'task_id' => $task->id,
                'name' => $originalName,
                'kind' => $kind,
                'size' => (int) $file->getSize(),
                'disk' => 'local',
                'path' => $path,
                'url' => null,
            ]);

            $created[] = $attachment->toFrontendArray();
        }

        if ($created !== []) {
            TaskActivity::query()->create([
                'task_id' => $task->id,
                'actor_id' => $user->id,
                'action' => 'menambahkan lampiran',
                'created_at' => now(),
            ]);
        }

        $freshTask = $task->fresh(['checklistItems', 'links', 'attachments', 'activities']) ?? $task;

        return response()->json([
            'attachments' => $created,
            'task' => $freshTask->toFrontendArray(),
        ], 201);
    }

    public function destroy(TaskAttachment $attachment): JsonResponse
    {
        $task = $attachment->task;
        Gate::authorize('update', $task);

        if ($attachment->path !== null) {
            Storage::disk($attachment->disk)->delete($attachment->path);
        }

        $attachment->delete();

        $freshTask = $task->fresh(['checklistItems', 'links', 'attachments', 'activities']) ?? $task;

        return response()->json([
            'ok' => true,
            'task' => $freshTask->toFrontendArray(),
        ]);
    }

    public function download(TaskAttachment $attachment): StreamedResponse|JsonResponse
    {
        $task = $attachment->task;
        Gate::authorize('view', $task);

        if ($attachment->path === null || ! Storage::disk($attachment->disk)->exists($attachment->path)) {
            return response()->json([
                'message' => 'File lampiran belum tersedia di penyimpanan server.',
            ], 404);
        }

        return Storage::disk($attachment->disk)->download($attachment->path, $attachment->name);
    }
}
