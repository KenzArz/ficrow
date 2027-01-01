<?php

namespace App\Policies;

use App\Models\Contract;
use App\Models\User;

class ContractPolicy
{
    public function view(User $user, Contract $contract): bool
    {
        return $user->id === $contract->client_id || $user->id === $contract->freelancer_id;
    }

    public function approve(User $user, Contract $contract): bool
    {
        if ($user->isClient() && $user->id === $contract->client_id) {
            return true;
        }

        return $user->isFreelancer() && $user->id === $contract->freelancer_id;
    }
}
