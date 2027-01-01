<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brief;
use App\Models\Message;
use App\Models\Room;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class MessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $roomId = $request->query('roomId');
        $briefId = $request->query('briefId');

        if (is_string($roomId) && $roomId !== '') {
            $room = Room::query()->findOrFail($roomId);
            Gate::authorize('view', $room);

            $messages = $room->messages()->get();

            return response()->json(
                $messages->map(fn (Message $message): array => $message->toFrontendArray())->values(),
            );
        }

        if (is_string($briefId) && $briefId !== '') {
            $brief = Brief::query()->findOrFail($briefId);
            Gate::authorize('view', $brief);

            $messages = $brief->messages()->get();

            return response()->json(
                $messages->map(fn (Message $message): array => $message->toFrontendArray())->values(),
            );
        }

        return response()->json([]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'roomId' => ['nullable', 'uuid', 'exists:rooms,id', 'required_without:briefId'],
            'briefId' => ['nullable', 'uuid', 'exists:briefs,id', 'required_without:roomId'],
            'content' => ['required', 'string', 'max:5000'],
            'candidateId' => ['nullable', 'uuid', 'exists:candidates,id'],
            'imageUrl' => ['nullable', 'url', 'max:2048'],
            'image' => ['nullable', 'image', 'max:5120'],
        ]);

        $room = isset($validated['roomId']) ? Room::query()->findOrFail((string) $validated['roomId']) : null;
        $brief = isset($validated['briefId']) ? Brief::query()->findOrFail((string) $validated['briefId']) : null;

        if ($room !== null) {
            Gate::authorize('sendMessage', $room);
        }

        if ($brief !== null) {
            Gate::authorize('update', $brief);
        }

        $imageUrl = isset($validated['imageUrl']) ? (string) $validated['imageUrl'] : null;

        if ($request->hasFile('image')) {
            /** @var UploadedFile $file */
            $file = $request->file('image');
            $storedPath = $file->store('chat-images', 'public');
            if (is_string($storedPath)) {
                $imageUrl = Storage::disk('public')->url($storedPath);
            }
        }

        /** @var Message $message */
        $message = DB::transaction(function () use ($validated, $room, $brief, $user, $imageUrl): Message {
            $message = Message::query()->create([
                'room_id' => $room?->id,
                'brief_id' => $brief?->id,
                'sender_type' => Message::SENDER_USER,
                'sender_id' => $user->id,
                'content' => trim((string) $validated['content']),
                'image_url' => $imageUrl,
                'candidate_id' => isset($validated['candidateId']) ? (string) $validated['candidateId'] : null,
            ]);

            if ($room !== null) {
                $room->last_message_at = $message->created_at ?? now();

                if ($user->id === $room->client_id) {
                    $room->freelancer_unread_count += 1;
                } elseif ($user->id === $room->freelancer_id) {
                    $room->client_unread_count += 1;
                }

                $room->save();
            }

            return $message;
        });

        return response()->json($message->toFrontendArray(), 201);
    }
}
