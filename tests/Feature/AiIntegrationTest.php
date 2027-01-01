<?php

use App\Models\Brief;
use App\Models\Candidate;
use App\Models\FreelancerProfile;
use App\Models\KanbanTask;
use App\Models\Offer;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\Http;

test('nvidia ai chat executes safe tools and keeps send_offer gated behind client approval', function () {
    config()->set('services.nvidia.api_key', 'nvapi-test-key');
    config()->set('services.nvidia.base_url', 'https://integrate.api.nvidia.com/v1');
    config()->set('services.nvidia.model', 'meta/llama-3.3-70b-instruct');

    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create(['full_name' => 'Raika Pratama']);

    FreelancerProfile::query()->create([
        'user_id' => $freelancer->id,
        'title' => 'Web Developer',
        'price_from' => 500000,
        'rating' => 4.8,
        'review_count' => 24,
        'project_count' => 18,
        'skills' => ['Laravel', 'React', 'Tailwind CSS'],
        'bio' => 'Spesialis website UMKM.',
    ]);

    $brief = Brief::query()->create([
        'client_id' => $client->id,
        'title' => 'Website UMKM Batik',
        'category' => 'Web Development',
    ]);

    Http::fake([
        'https://integrate.api.nvidia.com/v1/chat/completions' => Http::response([
            'choices' => [
                [
                    'message' => [
                        'role' => 'assistant',
                        'content' => 'Saya sudah memperbarui draft brief dan menemukan freelancer yang cocok.',
                        'tool_calls' => [
                            [
                                'id' => 'call_1',
                                'type' => 'function',
                                'function' => [
                                    'name' => 'update_brief_draft',
                                    'arguments' => json_encode([
                                        'draft' => [
                                            'summary' => 'Website katalog batik untuk UMKM.',
                                            'audience' => 'Pembeli ritel dan reseller batik.',
                                        ],
                                    ]),
                                ],
                            ],
                            [
                                'id' => 'call_2',
                                'type' => 'function',
                                'function' => [
                                    'name' => 'recommend_freelancers',
                                    'arguments' => json_encode(['limit' => 3]),
                                ],
                            ],
                            [
                                'id' => 'call_3',
                                'type' => 'function',
                                'function' => [
                                    'name' => 'send_offer',
                                    'arguments' => json_encode([
                                        'freelancerId' => $freelancer->id,
                                        'title' => 'Website UMKM Batik',
                                        'amount' => 1500000,
                                        'durationDays' => 14,
                                    ]),
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ], 200),
    ]);

    $response = $this->actingAs($client)
        ->postJson('/api/ai/briefs/'.$brief->id.'/chat', [
            'message' => 'Saya mau buat website katalog batik untuk reseller, sekalian rekomendasikan freelancer.',
        ])
        ->assertOk()
        ->assertJsonPath('brief.draft.summary', 'Website katalog batik untuk UMKM.')
        ->assertJsonPath('brief.draft.audience', 'Pembeli ritel dan reseller batik.');

    expect($response->json('candidates'))->toHaveCount(1);
    expect(Candidate::query()->where('brief_id', $brief->id)->count())->toBe(1);
    // send_offer must NOT auto-create offer without explicit client confirmation
    expect(Offer::query()->count())->toBe(0);
});

test('ai send_offer tool requires approvedByClient true', function () {
    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create();

    FreelancerProfile::query()->create([
        'user_id' => $freelancer->id,
        'title' => 'UI/UX Designer',
        'price_from' => 450000,
        'rating' => 4.9,
        'review_count' => 10,
        'project_count' => 12,
        'skills' => ['Figma'],
        'bio' => 'Desainer UI/UX.',
    ]);

    $brief = Brief::query()->create([
        'client_id' => $client->id,
        'title' => 'Redesain Aplikasi',
        'category' => 'UI/UX Design',
    ]);

    $this->actingAs($client)
        ->postJson('/api/ai/offers/send', [
            'briefId' => $brief->id,
            'freelancerId' => $freelancer->id,
            'title' => 'Redesain Aplikasi',
            'description' => 'Redesain 5 layar utama.',
            'amount' => 1200000,
            'durationDays' => 10,
            'approvedByClient' => false,
        ])
        ->assertUnprocessable()
        ->assertJsonPath('error.code', 'APPROVAL_REQUIRED');

    $this->actingAs($client)
        ->postJson('/api/ai/offers/send', [
            'briefId' => $brief->id,
            'freelancerId' => $freelancer->id,
            'title' => 'Redesain Aplikasi',
            'description' => 'Redesain 5 layar utama.',
            'amount' => 1200000,
            'durationDays' => 10,
            'approvedByClient' => true,
        ])
        ->assertOk()
        ->assertJsonPath('success', true);

    expect(Offer::query()->count())->toBe(1);
});

test('ai board recommendation analyzes real kanban tasks', function () {
    config()->set('services.nvidia.api_key', '');

    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create();

    $project = Project::query()->create([
        'client_id' => $client->id,
        'freelancer_id' => $freelancer->id,
        'title' => 'Dashboard Analitik',
        'category' => 'Data Analysis',
        'status' => Project::STATUS_REVISION,
        'deadline' => now()->addDays(5)->format('Y-m-d'),
    ]);

    KanbanTask::query()->create([
        'project_id' => $project->id,
        'assignee_id' => $freelancer->id,
        'code' => 'DA-01',
        'title' => 'Perbaiki grafik tren bulanan',
        'description' => 'Label sumbu X tumpang tindih.',
        'status' => KanbanTask::STATUS_TODO,
        'priority' => KanbanTask::PRIORITY_HIGH,
        'due_date' => now()->addDay()->format('Y-m-d'),
        'labels' => ['Revisi'],
        'revision_number' => 1,
        'revision_resolved' => false,
    ]);

    $this->actingAs($freelancer)
        ->postJson('/api/ai/projects/'.$project->id.'/board-recommendation')
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.items.0.taskCode', 'DA-01')
        ->assertJsonPath('data.items.0.tone', 'warning');
});
