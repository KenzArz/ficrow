<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Models\Project;
use App\Models\User;
use App\Services\EscrowPaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PaymentController extends Controller
{
    public function show(Project $project): JsonResponse
    {
        Gate::authorize('view', $project);

        $payment = $project->payment;

        if ($payment === null) {
            return response()->json(null);
        }

        return response()->json($payment->toFrontendArray());
    }

    public function payDp(
        Request $request,
        Project $project,
        EscrowPaymentService $paymentService,
    ): JsonResponse {
        Gate::authorize('pay', $project);

        /** @var User $user */
        $user = $request->user();

        $payment = $paymentService->payDp($project, $user);

        return response()->json($payment->toFrontendArray());
    }

    public function payFinal(
        Request $request,
        Project $project,
        EscrowPaymentService $paymentService,
    ): JsonResponse {
        Gate::authorize('pay', $project);

        /** @var User $user */
        $user = $request->user();

        $payment = $paymentService->payFinal($project, $user);

        return response()->json($payment->toFrontendArray());
    }

    public function transactions(Project $project): JsonResponse
    {
        Gate::authorize('view', $project);

        $payment = $project->payment;

        if ($payment === null) {
            return response()->json([]);
        }

        $items = $payment->transactions->map(fn (PaymentTransaction $tx): array => [
            'id' => $tx->id,
            'stage' => $tx->stage,
            'amount' => $tx->amount,
            'status' => $tx->status,
            'provider' => $tx->provider,
            'reference' => $tx->reference,
            'paidAt' => $tx->paid_at?->toIso8601String(),
        ])->values();

        return response()->json($items);
    }
}
