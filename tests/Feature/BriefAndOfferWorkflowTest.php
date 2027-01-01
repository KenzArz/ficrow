<?php

use App\Models\Brief;
use App\Models\Contract;
use App\Models\FreelancerProfile;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Models\Room;
use App\Models\User;

test('client creates, updates, and finalizes brief while outsiders are blocked', function () {
    $client = User::factory()->client()->create();
    $otherClient = User::factory()->client()->create();

    $createResponse = $this->actingAs($client)
        ->postJson('/api/briefs', [
            'title' => 'Website Kafe Kopi',
            'category' => 'Web Development',
        ])
        ->assertCreated();

    $briefId = (string) $createResponse->json('id');

    $this->actingAs($otherClient)
        ->getJson('/api/briefs/'.$briefId)
        ->assertForbidden();

    $this->actingAs($client)
        ->postJson('/api/briefs/'.$briefId.'/finalize')
        ->assertUnprocessable();

    $this->actingAs($client)
        ->patchJson('/api/briefs/'.$briefId, [
            'draft' => [
                'summary' => 'Website profil kafe kopi lokal.',
                'scope' => 'Beranda, menu, lokasi, kontak.',
                'outOfScope' => 'Delivery dan payment gateway.',
                'audience' => 'Pelanggan kopi usia 20-35.',
                'estimate' => 'Rp2.500.000, durasi 14 hari.',
                'deliverables' => 'Source code + deploy staging.',
                'assets' => 'Logo dan foto menu.',
            ],
        ])
        ->assertOk()
        ->assertJsonPath('draft.summary', 'Website profil kafe kopi lokal.');

    $this->actingAs($client)
        ->postJson('/api/briefs/'.$briefId.'/finalize')
        ->assertOk()
        ->assertJsonPath('status', Brief::STATUS_FINALIZED);
});

test('accepting an offer atomically creates project, room, contract, and payment', function () {
    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create();
    $otherFreelancer = User::factory()->freelancer()->create();

    FreelancerProfile::query()->create([
        'user_id' => $freelancer->id,
        'title' => 'Web Developer',
        'price_from' => 1000000,
        'rating' => 4.9,
        'review_count' => 10,
        'project_count' => 8,
        'skills' => ['Laravel', 'React'],
        'bio' => 'Fullstack developer.',
    ]);

    $brief = Brief::query()->create([
        'client_id' => $client->id,
        'title' => 'Landing Page Kopi',
        'category' => 'Web Development',
    ]);

    $offerResponse = $this->actingAs($client)
        ->postJson('/api/offers', [
            'briefId' => $brief->id,
            'freelancerId' => $freelancer->id,
            'title' => 'Landing Page Kopi',
            'description' => 'Buat landing page responsif.',
            'amount' => 2000000,
            'durationDays' => 14,
        ])
        ->assertCreated();

    $offerId = (string) $offerResponse->json('id');

    $this->actingAs($otherFreelancer)
        ->postJson('/api/offers/'.$offerId.'/accept')
        ->assertForbidden();

    $acceptResponse = $this->actingAs($freelancer)
        ->postJson('/api/offers/'.$offerId.'/accept')
        ->assertOk()
        ->assertJsonPath('offer.status', 'Diterima')
        ->assertJsonPath('project.status', Project::STATUS_NEGOTIATION)
        ->assertJsonPath('contract.status', Contract::STATUS_PENDING);

    $roomId = (string) $acceptResponse->json('room.id');
    $projectId = (string) $acceptResponse->json('project.id');

    expect(Room::query()->where('id', $roomId)->exists())->toBeTrue();
    expect(Contract::query()->where('room_id', $roomId)->exists())->toBeTrue();
    expect(ProjectPayment::query()->where('project_id', $projectId)->value('total_amount'))->toBe(2000000);
});
