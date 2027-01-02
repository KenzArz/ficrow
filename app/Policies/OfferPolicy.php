<?php

namespace App\Policies;

use App\Models\Offer;
use App\Models\User;

class OfferPolicy
{
    public function view(User $user, Offer $offer): bool
    {
        return $user->id === $offer->client_id || $user->id === $offer->freelancer_id;
    }

    public function create(User $user): bool
    {
        return $user->isClient();
    }

    public function respond(User $user, Offer $offer): bool
    {
        return $user->isFreelancer()
            && $user->id === $offer->freelancer_id
            && $offer->status === Offer::STATUS_PENDING;
    }
}
