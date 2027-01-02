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
 * @property string $text
 * @property bool $done
 * @property int $position
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read KanbanTask $task
 */
#[Fillable(['task_id', 'text', 'done', 'position'])]
class TaskChecklistItem extends Model
{
    use HasUuidV4;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'done' => 'boolean',
            'position' => 'integer',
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
     * @return array{id: string, text: string, done: bool}
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'text' => $this->text,
            'done' => $this->done,
        ];
    }
}
