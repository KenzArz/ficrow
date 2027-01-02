<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $project_id
 * @property string $assignee_id
 * @property string $code
 * @property string $title
 * @property string $description
 * @property string $status
 * @property string $priority
 * @property Carbon|null $due_date
 * @property list<string> $labels
 * @property int|null $revision_number
 * @property bool $revision_resolved
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Project $project
 * @property-read User $assignee
 * @property-read Collection<int, TaskChecklistItem> $checklistItems
 * @property-read Collection<int, TaskLink> $links
 * @property-read Collection<int, TaskAttachment> $attachments
 * @property-read Collection<int, TaskActivity> $activities
 */
#[Fillable([
    'project_id',
    'assignee_id',
    'code',
    'title',
    'description',
    'status',
    'priority',
    'due_date',
    'labels',
    'revision_number',
    'revision_resolved',
])]
class KanbanTask extends Model
{
    use HasUuidV4;

    public const STATUS_BACKLOG = 'Backlog';

    public const STATUS_TODO = 'Todo';

    public const STATUS_IN_PROGRESS = 'In Progress';

    public const STATUS_DONE = 'Done';

    public const PRIORITY_LOW = 'Rendah';

    public const PRIORITY_MEDIUM = 'Sedang';

    public const PRIORITY_HIGH = 'Tinggi';

    /**
     * @var list<string>
     */
    public const STATUSES = [
        self::STATUS_BACKLOG,
        self::STATUS_TODO,
        self::STATUS_IN_PROGRESS,
        self::STATUS_DONE,
    ];

    /**
     * @var list<string>
     */
    public const PRIORITIES = [
        self::PRIORITY_LOW,
        self::PRIORITY_MEDIUM,
        self::PRIORITY_HIGH,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'due_date' => 'date',
            'labels' => 'array',
            'revision_number' => 'integer',
            'revision_resolved' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    /**
     * @return HasMany<TaskChecklistItem, $this>
     */
    public function checklistItems(): HasMany
    {
        return $this->hasMany(TaskChecklistItem::class, 'task_id')->orderBy('position');
    }

    /**
     * @return HasMany<TaskLink, $this>
     */
    public function links(): HasMany
    {
        return $this->hasMany(TaskLink::class, 'task_id');
    }

    /**
     * @return HasMany<TaskAttachment, $this>
     */
    public function attachments(): HasMany
    {
        return $this->hasMany(TaskAttachment::class, 'task_id');
    }

    /**
     * @return HasMany<TaskActivity, $this>
     */
    public function activities(): HasMany
    {
        return $this->hasMany(TaskActivity::class, 'task_id')->orderBy('created_at');
    }

    public static function nextCodeForProject(string $projectId): string
    {
        $codes = self::query()
            ->where('project_id', $projectId)
            ->orderBy('created_at')
            ->pluck('code');

        if ($codes->isEmpty()) {
            return 'T-01';
        }

        $prefix = 'T';
        $first = (string) $codes->first();
        if (preg_match('/^([A-Z]+)-(\d+)$/', $first, $matches) === 1) {
            $prefix = $matches[1];
        }

        $highest = 0;
        foreach ($codes as $code) {
            if (preg_match('/^'.preg_quote($prefix, '/').'-(\d+)$/', (string) $code, $m) === 1) {
                $highest = max($highest, (int) $m[1]);
            }
        }

        return sprintf('%s-%02d', $prefix, $highest + 1);
    }

    /**
     * @return array<string, mixed>
     */
    public function toFrontendArray(): array
    {
        $this->loadMissing(['checklistItems', 'links', 'attachments', 'activities']);

        return [
            'id' => $this->id,
            'projectId' => $this->project_id,
            'code' => $this->code,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status,
            'priority' => $this->priority,
            'dueDate' => $this->due_date?->format('Y-m-d'),
            'labels' => $this->labels,
            'checklist' => $this->checklistItems->map(
                fn (TaskChecklistItem $item): array => $item->toFrontendArray(),
            )->values()->all(),
            'attachments' => $this->attachments->map(
                fn (TaskAttachment $attachment): array => $attachment->toFrontendArray(),
            )->values()->all(),
            'links' => $this->links->map(
                fn (TaskLink $link): array => $link->toFrontendArray(),
            )->values()->all(),
            'assigneeId' => $this->assignee_id,
            'revisionNumber' => $this->revision_number,
            'revisionResolved' => $this->revision_resolved,
            'activities' => $this->activities->map(
                fn (TaskActivity $activity): array => $activity->toFrontendArray(),
            )->values()->all(),
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
