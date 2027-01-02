<?php

namespace App\Services;

use App\Models\Contract;
use App\Models\PaymentTransaction;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class EscrowPaymentService
{
    public function payDp(Project $project, User $payer, string $provider = 'escrow_sim'): ProjectPayment
    {
        return DB::transaction(function () use ($project, $payer, $provider): ProjectPayment {
            $contract = $project->contract;

            if ($contract !== null && $contract->status !== Contract::STATUS_AGREED) {
                throw ValidationException::withMessages([
                    'contract' => ['Kontrak harus disepakati kedua pihak sebelum pembayaran DP.'],
                ]);
            }

            $payment = $this->findOrCreatePayment($project);
            $dpAmount = $payment->dpAmount();

            if ($payment->isDpPaid()) {
                return $payment;
            }

            $chargeAmount = max($dpAmount - $payment->paid_amount, 0);
            $now = now();

            if ($chargeAmount > 0) {
                PaymentTransaction::query()->create([
                    'project_payment_id' => $payment->id,
                    'payer_id' => $payer->id,
                    'stage' => PaymentTransaction::STAGE_DP,
                    'amount' => $chargeAmount,
                    'status' => PaymentTransaction::STATUS_PAID,
                    'provider' => $provider,
                    'reference' => 'ESC-DP-'.strtoupper(Str::random(10)),
                    'metadata' => [
                        'project_id' => $project->id,
                        'percentage' => 40,
                    ],
                    'paid_at' => $now,
                ]);
            }

            $payment->paid_amount = max($payment->paid_amount, $dpAmount);
            $payment->dp_paid_at = $payment->dp_paid_at ?? $now;
            $payment->save();

            if (in_array($project->status, [Project::STATUS_NEGOTIATION, Project::STATUS_WAITING_DP], true)) {
                $project->status = Project::STATUS_RUNNING;
                $project->save();
            }

            return $payment->fresh() ?? $payment;
        });
    }

    public function payFinal(Project $project, User $payer, string $provider = 'escrow_sim'): ProjectPayment
    {
        return DB::transaction(function () use ($project, $payer, $provider): ProjectPayment {
            $payment = $this->findOrCreatePayment($project);

            if ($payment->isPaidOff()) {
                return $payment;
            }

            $remaining = $payment->remainingAmount();
            $now = now();

            if ($remaining > 0) {
                PaymentTransaction::query()->create([
                    'project_payment_id' => $payment->id,
                    'payer_id' => $payer->id,
                    'stage' => PaymentTransaction::STAGE_FINAL,
                    'amount' => $remaining,
                    'status' => PaymentTransaction::STATUS_PAID,
                    'provider' => $provider,
                    'reference' => 'ESC-FIN-'.strtoupper(Str::random(10)),
                    'metadata' => [
                        'project_id' => $project->id,
                        'percentage' => 60,
                    ],
                    'paid_at' => $now,
                ]);
            }

            $payment->paid_amount = $payment->total_amount;
            $payment->dp_paid_at = $payment->dp_paid_at ?? $now;
            $payment->final_paid_at = $now;
            $payment->save();

            $project->status = Project::STATUS_COMPLETED;
            $project->save();

            return $payment->fresh() ?? $payment;
        });
    }

    private function findOrCreatePayment(Project $project): ProjectPayment
    {
        $existing = $project->payment;

        if ($existing !== null) {
            return $existing;
        }

        $contract = $project->contract;
        $totalAmount = $contract !== null ? $contract->total_amount : 0;

        if ($totalAmount <= 0) {
            throw ValidationException::withMessages([
                'payment' => ['Nominal pembayaran proyek belum ditetapkan pada kontrak.'],
            ]);
        }

        return ProjectPayment::query()->create([
            'project_id' => $project->id,
            'total_amount' => $totalAmount,
            'paid_amount' => 0,
        ]);
    }
}
