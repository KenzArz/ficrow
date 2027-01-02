<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function view(User $user, Project $project): bool
    {
        return $user->id === $project->client_id || $user->id === $project->freelancer_id;
    }

    public function editBoard(User $user, Project $project): bool
    {
        return $user->isFreelancer() && $user->id === $project->freelancer_id;
    }

    public function pay(User $user, Project $project): bool
    {
        return $user->isClient() && $user->id === $project->client_id;
    }

    public function uploadDeliverable(User $user, Project $project): bool
    {
        return $user->isFreelancer() && $user->id === $project->freelancer_id;
    }

    public function reviewDeliverable(User $user, Project $project): bool
    {
        return $user->isClient() && $user->id === $project->client_id;
    }
}
