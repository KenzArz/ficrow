<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string|null $brief_id
 * @property string $client_id
 * @property string $freelancer_id
 * @property string $title
 * @property string $category
 * @property string $status
 * @property Carbon $deadline
 * @property string|null $cover_image_url
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Brief|null $brief
 * @property-read User $client
 * @property-read User $freelancer
 * @property-read Room|null $room
 * @property-read Contract|null $contract
 * @property-read ProjectPayment|null $payment
 * @property-read Collection<int, KanbanTask> $tasks
 * @property-read Collection<int, Deliverable> $deliverables
 */
#[Fillable([
    'brief_id',
    'client_id',
    'freelancer_id',
    'title',
    'category',
    'status',
    'deadline',
    'cover_image_url',
])]
class Project extends Model
{
    use HasUuidV4;

    public const STATUS_RUNNING = 'Berjalan';

    public const STATUS_NEGOTIATION = 'Negosiasi';

    public const STATUS_WAITING_DP = 'Menunggu DP';

    public const STATUS_WAITING_FINAL = 'Menunggu Pelunasan';

    public const STATUS_WAITING_REVIEW = 'Menunggu Review';

    public const STATUS_REVISION = 'Revisi';

    public const STATUS_COMPLETED = 'Selesai';

    public const DEFAULT_COVER_URL = 'https://images.unsplash.com/photo-1604973104381-870c92f10343?auto=format&fit=crop&w=800&h=420&q=80';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'deadline' => 'date',
        ];
    }

    /**
     * @return BelongsTo<Brief, $this>
     */
    public function brief(): BelongsTo
    {
        return $this->belongsTo(Brief::class, 'brief_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function freelancer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'freelancer_id');
    }

    /**
     * @return HasOne<Room, $this>
     */
    public function room(): HasOne
    {
        return $this->hasOne(Room::class, 'project_id');
    }

    /**
     * @return HasOne<Contract, $this>
     */
    public function contract(): HasOne
    {
        return $this->hasOne(Contract::class, 'project_id');
    }

    /**
     * @return HasOne<ProjectPayment, $this>
     */
    public function payment(): HasOne
    {
        return $this->hasOne(ProjectPayment::class, 'project_id');
    }

    /**
     * @return HasMany<KanbanTask, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(KanbanTask::class, 'project_id');
    }

    /**
     * @return HasMany<Deliverable, $this>
     */
    public function deliverables(): HasMany
    {
        return $this->hasMany(Deliverable::class, 'project_id')->latest('created_at');
    }

    /**
     * @return array{
     *     id: string,
     *     briefId: string|null,
     *     clientId: string,
     *     freelancerId: string,
     *     title: string,
     *     category: string,
     *     status: string,
     *     deadline: string,
     *     progress: int|null,
     *     taskTotal: int|null,
     *     coverImageUrl: string,
     *     createdAt: string,
     *     updatedAt: string
     * }
     */
    public function toFrontendArray(): array
    {
        $tasks = $this->relationLoaded('tasks') ? $this->tasks : $this->tasks()->get(['id', 'status']);
        $total = $tasks->count();
        $done = $total > 0 ? $tasks->where('status', KanbanTask::STATUS_DONE)->count() : null;

        return [
            'id' => $this->id,
            'briefId' => $this->brief_id,
            'clientId' => $this->client_id,
            'freelancerId' => $this->freelancer_id,
            'title' => $this->title,
            'category' => $this->category,
            'status' => $this->status,
            'deadline' => $this->deadline->format('Y-m-d'),
            'progress' => $total > 0 ? $done : null,
            'taskTotal' => $total > 0 ? $total : null,
            'coverImageUrl' => $this->cover_image_url ?? self::DEFAULT_COVER_URL,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
