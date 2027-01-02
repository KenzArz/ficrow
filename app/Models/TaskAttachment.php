<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $task_id
 * @property string $name
 * @property string $kind
 * @property int $size
 * @property string $disk
 * @property string|null $path
 * @property string|null $url
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read KanbanTask $task
 */
#[Fillable(['task_id', 'name', 'kind', 'size', 'disk', 'path', 'url'])]
class TaskAttachment extends Model
{
    use HasUuidV4;

    public const KIND_IMAGE = 'image';

    public const KIND_PDF = 'pdf';

    public const KIND_ARCHIVE = 'archive';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<KanbanTask, $this>
     */
    public function task(): BelongsTo
    {
        return $this->belongsTo(KanbanTask::class, 'task_id');
    }

    /**
     * @return array{id: string, name: string, kind: string, size: int, url: string|null, downloadUrl: string|null}
     */
    public function toFrontendArray(): array
    {
        $downloadUrl = $this->path !== null
            ? route('api.attachments.download', ['attachment' => $this->id], false)
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'kind' => $this->kind,
            'size' => $this->size,
            'url' => $this->url ?? ($this->kind === self::KIND_IMAGE ? $downloadUrl : null),
            'downloadUrl' => $downloadUrl,
        ];
    }
}
