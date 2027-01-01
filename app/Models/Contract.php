<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $room_id
 * @property string $project_id
 * @property string|null $brief_id
 * @property string $client_id
 * @property string $freelancer_id
 * @property string $title
 * @property string $category
 * @property string $status
 * @property bool $client_approved
 * @property bool $freelancer_approved
 * @property int $total_amount
 * @property int $duration_days
 * @property Carbon $target_date
 * @property int $max_revisions
 * @property int $additional_revision_fee
 * @property string $other_terms
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Room $room
 * @property-read Project $project
 * @property-read Brief|null $brief
 * @property-read User $client
 * @property-read User $freelancer
 */
#[Fillable([
    'room_id',
    'project_id',
    'brief_id',
    'client_id',
    'freelancer_id',
    'title',
    'category',
    'status',
    'client_approved',
    'freelancer_approved',
    'total_amount',
    'duration_days',
    'target_date',
    'max_revisions',
    'additional_revision_fee',
    'other_terms',
])]
class Contract extends Model
{
    use HasUuidV4;

    public const STATUS_PENDING = 'menunggu';

    public const STATUS_AGREED = 'disepakati';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_approved' => 'boolean',
            'freelancer_approved' => 'boolean',
            'total_amount' => 'integer',
            'duration_days' => 'integer',
            'target_date' => 'date',
            'max_revisions' => 'integer',
            'additional_revision_fee' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Room, $this>
     */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'room_id');
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id');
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

    public function dpAmount(): int
    {
        return (int) round($this->total_amount * 0.4);
    }

    public function finalAmount(): int
    {
        return $this->total_amount - $this->dpAmount();
    }

    /**
     * @return array{
     *     id: string,
     *     roomId: string,
     *     projectId: string,
     *     briefId: string|null,
     *     title: string,
     *     category: string,
     *     clientId: string,
     *     freelancerId: string,
     *     status: string,
     *     clientApproved: bool,
     *     freelancerApproved: bool,
     *     totalAmount: int,
     *     durationDays: int,
     *     targetDate: string,
     *     maxRevisions: int,
     *     additionalRevisionFee: int,
     *     otherTerms: string,
     *     createdAt: string
     * }
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'roomId' => $this->room_id,
            'projectId' => $this->project_id,
            'briefId' => $this->brief_id,
            'title' => $this->title,
            'category' => $this->category,
            'clientId' => $this->client_id,
            'freelancerId' => $this->freelancer_id,
            'status' => $this->status,
            'clientApproved' => $this->client_approved,
            'freelancerApproved' => $this->freelancer_approved,
            'totalAmount' => $this->total_amount,
            'durationDays' => $this->duration_days,
            'targetDate' => $this->target_date->format('Y-m-d'),
            'maxRevisions' => $this->max_revisions,
            'additionalRevisionFee' => $this->additional_revision_fee,
            'otherTerms' => $this->other_terms,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
