<?php

use App\Models\Contract;
use App\Models\PaymentTransaction;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Models\Room;
use App\Models\User;

test('contract approval and escrow DP/final payments transition project lifecycle cleanly', function () {
    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create();

    $project = Project::query()->create([
        'client_id' => $client->id,
        'freelancer_id' => $freelancer->id,
        'title' => 'Aplikasi Katalog UMKM',
        'category' => 'Web Development',
        'status' => Project::STATUS_NEGOTIATION,
        'deadline' => now()->addDays(20)->format('Y-m-d'),
    ]);

    $room = Room::query()->create([
        'project_id' => $project->id,
        'client_id' => $client->id,
        'freelancer_id' => $freelancer->id,
        'project_title' => $project->title,
    ]);

    $contract = Contract::query()->create([
        'room_id' => $room->id,
        'project_id' => $project->id,
        'client_id' => $client->id,
        'freelancer_id' => $freelancer->id,
        'title' => $project->title,
        'category' => $project->category,
        'status' => Contract::STATUS_PENDING,
        'client_approved' => false,
        'freelancer_approved' => false,
        'total_amount' => 2000000,
        'duration_days' => 20,
        'target_date' => now()->addDays(20)->format('Y-m-d'),
        'max_revisions' => 2,
        'additional_revision_fee' => 150000,
        'other_terms' => 'Sesuai brief awal.',
    ]);

    ProjectPayment::query()->create([
        'project_id' => $project->id,
        'total_amount' => 2000000,
        'paid_amount' => 0,
    ]);

    // DP blocked before contract agreed
    $this->actingAs($client)
        ->postJson('/api/contracts/'.$contract->id.'/pay-dp')
        ->assertUnprocessable();

    // Client approves first
    $this->actingAs($client)
        ->postJson('/api/contracts/'.$contract->id.'/approve')
        ->assertOk()
        ->assertJsonPath('clientApproved', true)
        ->assertJsonPath('freelancerApproved', false)
        ->assertJsonPath('status', Contract::STATUS_PENDING);

    // Freelancer approves -> contract agreed & project awaits DP
    $this->actingAs($freelancer)
        ->postJson('/api/contracts/'.$contract->id.'/approve')
        ->assertOk()
        ->assertJsonPath('status', Contract::STATUS_AGREED);

    expect($project->fresh()?->status)->toBe(Project::STATUS_WAITING_DP);

    // Freelancer cannot pay DP
    $this->actingAs($freelancer)
        ->postJson('/api/contracts/'.$contract->id.'/pay-dp')
        ->assertForbidden();

    // Client pays DP (40% = 800,000) -> project becomes Berjalan
    $this->actingAs($client)
        ->postJson('/api/contracts/'.$contract->id.'/pay-dp')
        ->assertOk()
        ->assertJsonPath('payment.paidAmount', 800000)
        ->assertJsonPath('payment.dpPaid', true)
        ->assertJsonPath('project.status', Project::STATUS_RUNNING);

    // Client pays final (60% = 1,200,000) -> project becomes Selesai
    $this->actingAs($client)
        ->postJson('/api/projects/'.$project->id.'/payment/final')
        ->assertOk()
        ->assertJsonPath('paidAmount', 2000000)
        ->assertJsonPath('isPaidOff', true);

    expect($project->fresh()?->status)->toBe(Project::STATUS_COMPLETED);
    expect(PaymentTransaction::query()->count())->toBe(2);

    $this->actingAs($client)
        ->getJson('/api/projects/'.$project->id.'/payment/transactions')
        ->assertOk()
        ->assertJsonCount(2);
});
