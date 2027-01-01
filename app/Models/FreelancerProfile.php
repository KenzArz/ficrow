<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $user_id
 * @property string $title
 * @property int $price_from
 * @property float $rating
 * @property int $review_count
 * @property int $project_count
 * @property list<string> $skills
 * @property string $bio
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 */
#[Fillable([
    'user_id',
    'title',
    'price_from',
    'rating',
    'review_count',
    'project_count',
    'skills',
    'bio',
])]
class FreelancerProfile extends Model
{
    protected $primaryKey = 'user_id';

    public $incrementing = false;

    protected $keyType = 'string';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price_from' => 'integer',
            'rating' => 'float',
            'review_count' => 'integer',
            'project_count' => 'integer',
            'skills' => 'array',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return array{id: string, title: string, priceFrom: int, rating: float, reviewCount: int, projectCount: int, skills: list<string>, bio: string}
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->user_id,
            'title' => $this->title,
            'priceFrom' => $this->price_from,
            'rating' => round((float) $this->rating, 1),
            'reviewCount' => $this->review_count,
            'projectCount' => $this->project_count,
            'skills' => $this->skills,
            'bio' => $this->bio,
        ];
    }
}
