<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $brief_id
 * @property string $freelancer_id
 * @property int $match_percentage
 * @property string $match_reason
 * @property string $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Brief $brief
 * @property-read User $freelancer
 */
#[Fillable([
    'brief_id',
    'freelancer_id',
    'match_percentage',
    'match_reason',
    'status',
])]
class Candidate extends Model
{
    use HasUuidV4;

    public const STATUS_AVAILABLE = 'tersedia';

    public const STATUS_SELECTED = 'terpilih';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'match_percentage' => 'integer',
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
    public function freelancer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'freelancer_id');
    }

    /**
     * @return array{id: string, briefId: string, freelancerId: string, matchPercentage: int, matchReason: string, status: string}
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'briefId' => $this->brief_id,
            'freelancerId' => $this->freelancer_id,
            'matchPercentage' => $this->match_percentage,
            'matchReason' => $this->match_reason,
            'status' => $this->status,
        ];
    }
}
