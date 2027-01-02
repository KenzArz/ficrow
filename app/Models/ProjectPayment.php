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
 * @property string $project_id
 * @property int $total_amount
 * @property int $paid_amount
 * @property CarbonInterface|null $dp_paid_at
 * @property CarbonInterface|null $final_paid_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read Project $project
 * @property-read Collection<int, PaymentTransaction> $transactions
 */
#[Fillable([
    'project_id',
    'total_amount',
    'paid_amount',
    'dp_paid_at',
    'final_paid_at',
])]
class ProjectPayment extends Model
{
    use HasUuidV4;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total_amount' => 'integer',
            'paid_amount' => 'integer',
            'dp_paid_at' => 'datetime',
            'final_paid_at' => 'datetime',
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
     * @return HasMany<PaymentTransaction, $this>
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(PaymentTransaction::class, 'project_payment_id')->latest('created_at');
    }

    public function dpAmount(): int
    {
        return (int) round($this->total_amount * 0.4);
    }

    public function remainingAmount(): int
    {
        return max($this->total_amount - $this->paid_amount, 0);
    }

    public function isDpPaid(): bool
    {
        return $this->paid_amount >= $this->dpAmount() && $this->total_amount > 0;
    }

    public function isPaidOff(): bool
    {
        return $this->total_amount > 0 && $this->paid_amount >= $this->total_amount;
    }

    /**
     * @return array{
     *     id: string,
     *     projectId: string,
     *     totalAmount: int,
     *     paidAmount: int,
     *     dpPaid: bool,
     *     isPaidOff: bool,
     *     updatedAt: string
     * }
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'projectId' => $this->project_id,
            'totalAmount' => $this->total_amount,
            'paidAmount' => $this->paid_amount,
            'dpPaid' => $this->isDpPaid(),
            'isPaidOff' => $this->isPaidOff(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
