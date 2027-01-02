<?php

namespace App\Policies;

use App\Models\Deliverable;
use App\Models\User;

class DeliverablePolicy
{
    public function view(User $user, Deliverable $deliverable): bool
    {
        $project = $deliverable->project;

        return $user->id === $project->client_id || $user->id === $project->freelancer_id;
    }

    public function review(User $user, Deliverable $deliverable): bool
    {
        $project = $deliverable->project;

        return $user->isClient()
            && $user->id === $project->client_id
            && $deliverable->kind === Deliverable::KIND_PREVIEW;
    }

    public function download(User $user, Deliverable $deliverable): bool
    {
        if (! $this->view($user, $deliverable)) {
            return false;
        }

        if ($deliverable->kind !== Deliverable::KIND_FINAL) {
            return true;
        }

        $project = $deliverable->project;

        if ($user->id === $project->freelancer_id) {
            return true;
        }

        $payment = $project->payment;

        return $payment !== null && $payment->isPaidOff();
    }
}
