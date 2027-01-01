<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class RoomController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $rooms = Room::query()
            ->where(function ($query) use ($user): void {
                $query->where('client_id', $user->id)
                    ->orWhere('freelancer_id', $user->id);
            })
            ->orderByDesc('last_message_at')
            ->get()
            ->map(fn (Room $room): array => $room->toFrontendArray($user))
            ->values();

        return response()->json($rooms);
    }

    public function show(Request $request, Room $room): JsonResponse
    {
        Gate::authorize('view', $room);

        /** @var User $user */
        $user = $request->user();

        return response()->json($room->toFrontendArray($user));
    }

    public function markRead(Request $request, Room $room): JsonResponse
    {
        Gate::authorize('view', $room);

        /** @var User $user */
        $user = $request->user();

        if ($user->id === $room->client_id) {
            $room->client_unread_count = 0;
        } elseif ($user->id === $room->freelancer_id) {
            $room->freelancer_unread_count = 0;
        }

        $room->save();

        return response()->json($room->toFrontendArray($user));
    }
}
