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
 * @property string $actor_id
 * @property string $action
 * @property Carbon $created_at
 * @property-read KanbanTask $task
 * @property-read User $actor
 */
#[Fillable(['task_id', 'actor_id', 'action', 'created_at'])]
class TaskActivity extends Model
{
    use HasUuidV4;

    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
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
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    /**
     * @return array{id: string, actorId: string, action: string, createdAt: string}
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'actorId' => $this->actor_id,
            'action' => $this->action,
            'createdAt' => $this->created_at->toIso8601String(),
        ];
    }
}
