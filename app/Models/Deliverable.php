<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $project_id
 * @property string $kind
 * @property string|null $version
 * @property string $title
 * @property string $file_name
 * @property string $disk
 * @property string|null $file_path
 * @property string|null $file_url
 * @property string|null $status
 * @property string|null $revision_note
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Project $project
 */
#[Fillable([
    'project_id',
    'kind',
    'version',
    'title',
    'file_name',
    'disk',
    'file_path',
    'file_url',
    'status',
    'revision_note',
])]
class Deliverable extends Model
{
    use HasUuidV4;

    public const KIND_PREVIEW = 'preview';

    public const KIND_FINAL = 'final';

    public const STATUS_WAITING_REVIEW = 'Menunggu Review';

    public const STATUS_APPROVED = 'Disetujui';

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id');
    }

    /**
     * @return array<string, mixed>
     */
    public function toFrontendArray(): array
    {
        $downloadUrl = $this->file_path !== null
            ? route('api.deliverables.download', ['deliverable' => $this->id], false)
            : $this->file_url;

        $base = [
            'id' => $this->id,
            'projectId' => $this->project_id,
            'kind' => $this->kind,
            'title' => $this->title,
            'fileName' => $this->file_name,
            'fileUrl' => $downloadUrl,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];

        if ($this->kind === self::KIND_PREVIEW) {
            return [
                ...$base,
                'version' => $this->version ?? 'V1',
                'status' => $this->status ?? self::STATUS_WAITING_REVIEW,
                'revisionNote' => $this->revision_note,
            ];
        }

        return $base;
    }
}
