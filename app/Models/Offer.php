<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property string $id
 * @property string $brief_id
 * @property string $client_id
 * @property string $freelancer_id
 * @property string|null $room_id
 * @property string $title
 * @property string $description
 * @property string $category
 * @property int $amount
 * @property int $duration_days
 * @property string $status
 * @property CarbonInterface $sent_at
 * @property CarbonInterface|null $responded_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read Brief $brief
 * @property-read User $client
 * @property-read User $freelancer
 * @property-read Room|null $room
 */
#[Fillable([
    'brief_id',
    'client_id',
    'freelancer_id',
    'room_id',
    'title',
    'description',
    'category',
    'amount',
    'duration_days',
    'status',
    'sent_at',
    'responded_at',
])]
class Offer extends Model
{
    use HasUuidV4;

    public const STATUS_PENDING = 'Menunggu';

    public const STATUS_REJECTED = 'Ditolak';

    public const STATUS_ACCEPTED = 'Diterima';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'duration_days' => 'integer',
            'sent_at' => 'datetime',
            'responded_at' => 'datetime',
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
     * @return BelongsTo<Room, $this>
     */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'room_id');
    }

    /**
     * @return array{
     *     id: string,
     *     briefId: string,
     *     clientId: string,
     *     freelancerId: string,
     *     title: string,
     *     description: string,
     *     category: string,
     *     amount: int,
     *     durationDays: int,
     *     status: string,
     *     sentAt: string,
     *     respondedAt: string|null,
     *     roomId: string|null
     * }
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'briefId' => $this->brief_id,
            'clientId' => $this->client_id,
            'freelancerId' => $this->freelancer_id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'amount' => $this->amount,
            'durationDays' => $this->duration_days,
            'status' => $this->status,
            'sentAt' => $this->sent_at->toIso8601String(),
            'respondedAt' => $this->responded_at?->toIso8601String(),
            'roomId' => $this->room_id,
        ];
    }
}
