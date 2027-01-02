<?php

namespace App\Policies;

use App\Models\Brief;
use App\Models\User;

class BriefPolicy
{
    public function view(User $user, Brief $brief): bool
    {
        return $user->id === $brief->client_id;
    }

    public function create(User $user): bool
    {
        return $user->isClient();
    }

    public function update(User $user, Brief $brief): bool
    {
        return $user->isClient() && $user->id === $brief->client_id;
    }
}
