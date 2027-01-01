<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brief;
use App\Models\Candidate;
use App\Models\Contract;
use App\Models\Offer;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Models\Room;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class OfferController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Offer::query()->orderByDesc('sent_at');

        if ($user->isClient()) {
            $query->where('client_id', $user->id);
        } else {
            $query->where('freelancer_id', $user->id);
        }

        return response()->json(
            $query->get()->map(fn (Offer $offer): array => $offer->toFrontendArray())->values(),
        );
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Offer::class);

        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'briefId' => ['required', 'uuid', 'exists:briefs,id'],
            'freelancerId' => ['required', 'uuid', 'exists:freelancer_profiles,user_id'],
            'title' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:80'],
            'amount' => ['required', 'integer', 'min:1'],
            'durationDays' => ['required', 'integer', 'min:1', 'max:365'],
        ]);

        $brief = Brief::query()->findOrFail((string) $validated['briefId']);
        Gate::authorize('update', $brief);

        /** @var Offer $offer */
        $offer = DB::transaction(function () use ($validated, $brief, $user): Offer {
            $offer = Offer::query()->create([
                'brief_id' => $brief->id,
                'client_id' => $user->id,
                'freelancer_id' => (string) $validated['freelancerId'],
                'title' => trim((string) $validated['title']),
                'description' => trim((string) $validated['description']),
                'category' => trim((string) ($validated['category'] ?? $brief->category)),
                'amount' => (int) $validated['amount'],
                'duration_days' => (int) $validated['durationDays'],
                'status' => Offer::STATUS_PENDING,
                'sent_at' => now(),
                'responded_at' => null,
                'room_id' => null,
            ]);

            Candidate::query()
                ->where('brief_id', $brief->id)
                ->update(['status' => Candidate::STATUS_AVAILABLE]);

            Candidate::query()
                ->where('brief_id', $brief->id)
                ->where('freelancer_id', (string) $validated['freelancerId'])
                ->update(['status' => Candidate::STATUS_SELECTED]);

            return $offer;
        });

        return response()->json($offer->toFrontendArray(), 201);
    }

    public function accept(Offer $offer): JsonResponse
    {
        Gate::authorize('respond', $offer);

        /** @var array{offer: Offer, room: Room, project: Project, contract: Contract} $result */
        $result = DB::transaction(function () use ($offer): array {
            $now = now();

            $project = Project::query()
                ->where('brief_id', $offer->brief_id)
                ->where('client_id', $offer->client_id)
                ->where('freelancer_id', $offer->freelancer_id)
                ->first();

            if ($project === null) {
                $project = Project::query()->create([
                    'brief_id' => $offer->brief_id,
                    'client_id' => $offer->client_id,
                    'freelancer_id' => $offer->freelancer_id,
                    'title' => $offer->title,
                    'category' => $offer->category,
                    'status' => Project::STATUS_NEGOTIATION,
                    'deadline' => $now->copy()->addDays($offer->duration_days)->format('Y-m-d'),
                    'cover_image_url' => Project::DEFAULT_COVER_URL,
                ]);
            }

            $room = Room::query()
                ->where('project_id', $project->id)
                ->first();

            if ($room === null) {
                $room = Room::query()->create([
                    'project_id' => $project->id,
                    'client_id' => $offer->client_id,
                    'freelancer_id' => $offer->freelancer_id,
                    'project_title' => $offer->title,
                    'client_unread_count' => 1,
                    'freelancer_unread_count' => 0,
                    'last_message_at' => $now,
                ]);
            }

            $contract = Contract::query()
                ->where('room_id', $room->id)
                ->first();

            if ($contract === null) {
                $contract = Contract::query()->create([
                    'room_id' => $room->id,
                    'project_id' => $project->id,
                    'brief_id' => $offer->brief_id,
                    'client_id' => $offer->client_id,
                    'freelancer_id' => $offer->freelancer_id,
                    'title' => $offer->title,
                    'category' => $offer->category,
                    'status' => Contract::STATUS_PENDING,
                    'client_approved' => false,
                    'freelancer_approved' => false,
                    'total_amount' => $offer->amount,
                    'duration_days' => $offer->duration_days,
                    'target_date' => $now->copy()->addDays($offer->duration_days)->format('Y-m-d'),
                    'max_revisions' => 2,
                    'additional_revision_fee' => 150000,
                    'other_terms' => 'Perubahan ruang lingkup di luar brief awal harus disepakati kedua pihak secara tertulis sebelum dikerjakan.',
                ]);
            }

            ProjectPayment::query()->firstOrCreate(
                ['project_id' => $project->id],
                [
                    'total_amount' => $offer->amount,
                    'paid_amount' => 0,
                ],
            );

            $offer->status = Offer::STATUS_ACCEPTED;
            $offer->responded_at = $now;
            $offer->room_id = $room->id;
            $offer->save();

            return [
                'offer' => $offer,
                'room' => $room,
                'project' => $project,
                'contract' => $contract,
            ];
        });

        /** @var User $viewer */
        $viewer = request()->user();

        return response()->json([
            'offer' => $result['offer']->toFrontendArray(),
            'room' => $result['room']->toFrontendArray($viewer),
            'project' => $result['project']->toFrontendArray(),
            'contract' => $result['contract']->toFrontendArray(),
        ]);
    }

    public function reject(Offer $offer): JsonResponse
    {
        Gate::authorize('respond', $offer);

        $offer->status = Offer::STATUS_REJECTED;
        $offer->responded_at = now();
        $offer->save();

        return response()->json($offer->toFrontendArray());
    }
}
