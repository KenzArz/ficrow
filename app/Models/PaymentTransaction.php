<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $project_payment_id
 * @property string $payer_id
 * @property string $stage
 * @property int $amount
 * @property string $status
 * @property string $provider
 * @property string $reference
 * @property array<string, mixed>|null $metadata
 * @property Carbon|null $paid_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read ProjectPayment $projectPayment
 * @property-read User $payer
 */
#[Fillable([
    'project_payment_id',
    'payer_id',
    'stage',
    'amount',
    'status',
    'provider',
    'reference',
    'metadata',
    'paid_at',
])]
class PaymentTransaction extends Model
{
    use HasUuidV4;

    public const STAGE_DP = 'dp';

    public const STAGE_FINAL = 'final';

    public const STAGE_REVISION = 'revision';

    public const STATUS_PENDING = 'pending';

    public const STATUS_PAID = 'paid';

    public const STATUS_FAILED = 'failed';

    public const STATUS_REFUNDED = 'refunded';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'metadata' => 'array',
            'paid_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ProjectPayment, $this>
     */
    public function projectPayment(): BelongsTo
    {
        return $this->belongsTo(ProjectPayment::class, 'project_payment_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'payer_id');
    }
}
