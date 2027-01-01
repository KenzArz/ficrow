<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $id
 * @property string $client_id
 * @property string $title
 * @property string $category
 * @property string $status
 * @property string|null $summary
 * @property string|null $scope
 * @property string|null $out_of_scope
 * @property string|null $audience
 * @property string|null $estimate
 * @property string|null $deliverables
 * @property string|null $assets
 * @property CarbonInterface|null $finalized_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read User $client
 * @property-read Collection<int, Candidate> $candidates
 * @property-read Collection<int, Message> $messages
 * @property-read Collection<int, Offer> $offers
 */
#[Fillable([
    'client_id',
    'title',
    'category',
    'status',
    'summary',
    'scope',
    'out_of_scope',
    'audience',
    'estimate',
    'deliverables',
    'assets',
    'finalized_at',
])]
class Brief extends Model
{
    use HasUuidV4;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_FINALIZED = 'finalized';

    /**
     * @var array<string, string>
     */
    public const DRAFT_FIELD_MAP = [
        'summary' => 'summary',
        'scope' => 'scope',
        'outOfScope' => 'out_of_scope',
        'audience' => 'audience',
        'estimate' => 'estimate',
        'deliverables' => 'deliverables',
        'assets' => 'assets',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'finalized_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    /**
     * @return HasMany<Candidate, $this>
     */
    public function candidates(): HasMany
    {
        return $this->hasMany(Candidate::class, 'brief_id');
    }

    /**
     * @return HasMany<Message, $this>
     */
    public function messages(): HasMany
    {
        return $this->hasMany(Message::class, 'brief_id')->orderBy('created_at');
    }

    /**
     * @return HasMany<Offer, $this>
     */
    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class, 'brief_id');
    }

    public function filledDraftCount(): int
    {
        $fields = [
            $this->summary,
            $this->scope,
            $this->out_of_scope,
            $this->audience,
            $this->estimate,
            $this->deliverables,
            $this->assets,
        ];

        $count = 0;

        foreach ($fields as $value) {
            if ($value !== null && trim($value) !== '') {
                $count++;
            }
        }

        return $count;
    }

    /**
     * @return array{
     *     id: string,
     *     title: string,
     *     clientId: string,
     *     category: string,
     *     status: string,
     *     finalizedAt: string|null,
     *     draft: array{
     *         summary: string|null,
     *         scope: string|null,
     *         outOfScope: string|null,
     *         audience: string|null,
     *         estimate: string|null,
     *         deliverables: string|null,
     *         assets: string|null
     *     },
     *     createdAt: string,
     *     updatedAt: string
     * }
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'clientId' => $this->client_id,
            'category' => $this->category,
            'status' => $this->status,
            'finalizedAt' => $this->finalized_at?->toIso8601String(),
            'draft' => [
                'summary' => $this->summary,
                'scope' => $this->scope,
                'outOfScope' => $this->out_of_scope,
                'audience' => $this->audience,
                'estimate' => $this->estimate,
                'deliverables' => $this->deliverables,
                'assets' => $this->assets,
            ],
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
