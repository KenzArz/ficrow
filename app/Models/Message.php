<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string|null $room_id
 * @property string|null $brief_id
 * @property string $sender_type
 * @property string|null $sender_id
 * @property string $content
 * @property string|null $image_url
 * @property string|null $candidate_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Room|null $room
 * @property-read Brief|null $brief
 * @property-read User|null $sender
 * @property-read Candidate|null $candidate
 */
#[Fillable([
    'room_id',
    'brief_id',
    'sender_type',
    'sender_id',
    'content',
    'image_url',
    'candidate_id',
])]
class Message extends Model
{
    use HasUuidV4;

    public const SENDER_USER = 'user';

    public const SENDER_AI = 'ai';

    /**
     * @return BelongsTo<Room, $this>
     */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'room_id');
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
    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    /**
     * @return BelongsTo<Candidate, $this>
     */
    public function candidate(): BelongsTo
    {
        return $this->belongsTo(Candidate::class, 'candidate_id');
    }

    /**
     * @return array{
     *     id: string,
     *     roomId: string|null,
     *     briefId: string|null,
     *     senderType: string,
     *     senderId: string|null,
     *     content: string,
     *     imageUrl: string|null,
     *     candidateId: string|null,
     *     createdAt: string
     * }
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'roomId' => $this->room_id,
            'briefId' => $this->brief_id,
            'senderType' => $this->sender_type,
            'senderId' => $this->sender_id,
            'content' => $this->content,
            'imageUrl' => $this->image_url,
            'candidateId' => $this->candidate_id,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
