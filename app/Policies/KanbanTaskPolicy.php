<?php

namespace App\Policies;

use App\Models\KanbanTask;
use App\Models\User;

class KanbanTaskPolicy
{
    public function view(User $user, KanbanTask $task): bool
    {
        $project = $task->project;

        return $user->id === $project->client_id || $user->id === $project->freelancer_id;
    }

    public function update(User $user, KanbanTask $task): bool
    {
        $project = $task->project;

        return $user->isFreelancer() && $user->id === $project->freelancer_id;
    }

    public function delete(User $user, KanbanTask $task): bool
    {
        return $this->update($user, $task);
    }
}
