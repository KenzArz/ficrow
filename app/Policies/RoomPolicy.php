<?php

namespace App\Policies;

use App\Models\Room;
use App\Models\User;

class RoomPolicy
{
    public function view(User $user, Room $room): bool
    {
        return $user->id === $room->client_id || $user->id === $room->freelancer_id;
    }

    public function sendMessage(User $user, Room $room): bool
    {
        return $this->view($user, $room);
    }
}
