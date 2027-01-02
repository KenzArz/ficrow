<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\Project;
use App\Models\Room;
use App\Models\User;
use App\Services\EscrowPaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ContractController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $contracts = Contract::query()
            ->where(function ($query) use ($user): void {
                $query->where('client_id', $user->id)
                    ->orWhere('freelancer_id', $user->id);
            })
            ->latest('created_at')
            ->get()
            ->map(fn (Contract $contract): array => $contract->toFrontendArray())
            ->values();

        return response()->json($contracts);
    }

    public function showByRoom(Room $room): JsonResponse
    {
        Gate::authorize('view', $room);

        $contract = $room->contract;

        if ($contract === null) {
            return response()->json(null);
        }

        $payment = $contract->project->payment;

        return response()->json([
            ...$contract->toFrontendArray(),
            'dpPaid' => $payment !== null && $payment->isDpPaid(),
        ]);
    }

    public function approve(Request $request, Contract $contract): JsonResponse
    {
        Gate::authorize('approve', $contract);

        /** @var User $user */
        $user = $request->user();

        /** @var Contract $updated */
        $updated = DB::transaction(function () use ($contract, $user): Contract {
            if ($user->isClient() && $user->id === $contract->client_id) {
                $contract->client_approved = true;
            }

            if ($user->isFreelancer() && $user->id === $contract->freelancer_id) {
                $contract->freelancer_approved = true;
            }

            if ($contract->client_approved && $contract->freelancer_approved) {
                $contract->status = Contract::STATUS_AGREED;

                $project = $contract->project;
                if ($project->status === Project::STATUS_NEGOTIATION) {
                    $project->status = Project::STATUS_WAITING_DP;
                    $project->save();
                }
            }

            $contract->save();

            return $contract->fresh() ?? $contract;
        });

        $payment = $updated->project->payment;

        return response()->json([
            ...$updated->toFrontendArray(),
            'dpPaid' => $payment !== null && $payment->isDpPaid(),
        ]);
    }

    public function payDp(
        Request $request,
        Contract $contract,
        EscrowPaymentService $paymentService,
    ): JsonResponse {
        $project = $contract->project;
        Gate::authorize('pay', $project);

        /** @var User $user */
        $user = $request->user();

        $payment = $paymentService->payDp($project, $user);

        return response()->json([
            'contract' => [
                ...$contract->toFrontendArray(),
                'dpPaid' => $payment->isDpPaid(),
            ],
            'payment' => $payment->toFrontendArray(),
            'project' => ($project->fresh() ?? $project)->toFrontendArray(),
        ]);
    }
}
