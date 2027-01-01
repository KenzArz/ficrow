<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property string $id
 * @property string|null $project_id
 * @property string $client_id
 * @property string $freelancer_id
 * @property string $project_title
 * @property int $client_unread_count
 * @property int $freelancer_unread_count
 * @property CarbonInterface|null $last_message_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read Project|null $project
 * @property-read User $client
 * @property-read User $freelancer
 * @property-read Contract|null $contract
 * @property-read Collection<int, Message> $messages
 */
#[Fillable([
    'project_id',
    'client_id',
    'freelancer_id',
    'project_title',
    'client_unread_count',
    'freelancer_unread_count',
    'last_message_at',
])]
class Room extends Model
{
    use HasUuidV4;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_unread_count' => 'integer',
            'freelancer_unread_count' => 'integer',
            'last_message_at' => 'datetime',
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
     * @return HasOne<Contract, $this>
     */
    public function contract(): HasOne
    {
        return $this->hasOne(Contract::class, 'room_id');
    }

    /**
     * @return HasMany<Message, $this>
     */
    public function messages(): HasMany
    {
        return $this->hasMany(Message::class, 'room_id')->orderBy('created_at');
    }

    public function unreadCountFor(?User $user): int
    {
        if (! $user) {
            return $this->client_unread_count;
        }

        if ($user->id === $this->client_id) {
            return $this->client_unread_count;
        }

        if ($user->id === $this->freelancer_id) {
            return $this->freelancer_unread_count;
        }

        return 0;
    }

    /**
     * @return array{
     *     id: string,
     *     projectId: string|null,
     *     clientId: string,
     *     freelancerId: string,
     *     projectTitle: string,
     *     unreadCount: int,
     *     createdAt: string,
     *     lastMessageAt: string
     * }
     */
    public function toFrontendArray(?User $viewer = null): array
    {
        return [
            'id' => $this->id,
            'projectId' => $this->project_id,
            'clientId' => $this->client_id,
            'freelancerId' => $this->freelancer_id,
            'projectTitle' => $this->project_title,
            'unreadCount' => $this->unreadCountFor($viewer),
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'lastMessageAt' => ($this->last_message_at ?? $this->created_at ?? now())->toIso8601String(),
        ];
    }
}
