<?php

use App\Models\Deliverable;
use App\Models\KanbanTask;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('freelancer manages kanban tasks and attachments while client has read-only board access', function () {
    Storage::fake('local');

    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create();
    $outsider = User::factory()->freelancer()->create();

    $project = Project::query()->create([
        'client_id' => $client->id,
        'freelancer_id' => $freelancer->id,
        'title' => 'Portal Dokumentasi',
        'category' => 'Web Development',
        'status' => Project::STATUS_RUNNING,
        'deadline' => '2027-02-15',
    ]);

    // Client cannot create task
    $this->actingAs($client)
        ->postJson('/api/projects/'.$project->id.'/tasks', [
            'title' => 'Tugas ilegal',
            'status' => 'Todo',
            'priority' => 'Sedang',
        ])
        ->assertForbidden();

    // Due date past project deadline is rejected
    $this->actingAs($freelancer)
        ->postJson('/api/projects/'.$project->id.'/tasks', [
            'title' => 'Lewat tenggat',
            'status' => 'Todo',
            'priority' => 'Tinggi',
            'dueDate' => '2027-03-01',
        ])
        ->assertUnprocessable();

    // Freelancer creates task
    $taskResponse = $this->actingAs($freelancer)
        ->postJson('/api/projects/'.$project->id.'/tasks', [
            'title' => 'Setup API Backend',
            'description' => 'Membuat endpoint utama.',
            'status' => 'Todo',
            'priority' => 'Tinggi',
            'dueDate' => '2027-02-10',
            'labels' => ['Backend'],
            'checklist' => [
                ['text' => 'Buat migrasi', 'done' => false],
            ],
        ])
        ->assertCreated()
        ->assertJsonPath('code', 'T-01');

    $taskId = (string) $taskResponse->json('id');
    $checkItemId = (string) $taskResponse->json('checklist.0.id');

    // Move task logs activity
    $this->actingAs($freelancer)
        ->patchJson('/api/tasks/'.$taskId.'/move', ['status' => 'In Progress'])
        ->assertOk()
        ->assertJsonPath('status', 'In Progress')
        ->assertJsonPath('activities.1.action', 'memindahkan ke In Progress');

    // Toggle checklist item
    $this->actingAs($freelancer)
        ->patchJson('/api/tasks/'.$taskId.'/checklist/'.$checkItemId, ['done' => true])
        ->assertOk()
        ->assertJsonPath('checklist.0.done', true);

    // Upload real attachment
    $file = UploadedFile::fake()->create('arsitektur.pdf', 120, 'application/pdf');
    $uploadResponse = $this->actingAs($freelancer)
        ->post('/api/tasks/'.$taskId.'/attachments', ['files' => [$file]], ['Accept' => 'application/json'])
        ->assertCreated();

    $attachmentId = (string) $uploadResponse->json('attachments.0.id');

    // Client and freelancer can download; outsider is blocked
    $this->actingAs($client)
        ->get('/api/attachments/'.$attachmentId.'/download')
        ->assertOk();

    $this->actingAs($outsider)
        ->get('/api/attachments/'.$attachmentId.'/download')
        ->assertForbidden();

    // Freelancer deletes attachment
    $this->actingAs($freelancer)
        ->deleteJson('/api/attachments/'.$attachmentId)
        ->assertOk();
});

test('deliverable preview review creates revision task and final file stays locked until paid off', function () {
    Storage::fake('local');

    $client = User::factory()->client()->create();
    $freelancer = User::factory()->freelancer()->create();

    $project = Project::query()->create([
        'client_id' => $client->id,
        'freelancer_id' => $freelancer->id,
        'title' => 'Desain Kemasan',
        'category' => 'UI/UX Design',
        'status' => Project::STATUS_RUNNING,
        'deadline' => '2027-02-20',
    ]);

    ProjectPayment::query()->create([
        'project_id' => $project->id,
        'total_amount' => 1500000,
        'paid_amount' => 600000,
    ]);

    // Freelancer uploads preview
    $previewFile = UploadedFile::fake()->create('preview-v1.pdf', 200, 'application/pdf');
    $previewRes = $this->actingAs($freelancer)
        ->post('/api/projects/'.$project->id.'/deliverables', [
            'kind' => Deliverable::KIND_PREVIEW,
            'title' => 'Preview Kemasan',
            'file' => $previewFile,
        ], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('version', 'V1');

    $previewId = (string) $previewRes->json('id');
    expect($project->fresh()?->status)->toBe(Project::STATUS_WAITING_REVIEW);

    // Client can download preview immediately
    $this->actingAs($client)
        ->get('/api/deliverables/'.$previewId.'/download')
        ->assertOk();

    // Client requests revision -> creates revision Kanban task
    $this->actingAs($client)
        ->postJson('/api/deliverables/'.$previewId.'/revision', [
            'note' => 'Tolong perbesar logo pada sisi depan.',
        ])
        ->assertOk()
        ->assertJsonPath('task.revisionNumber', 1)
        ->assertJsonPath('project.status', Project::STATUS_REVISION);

    expect(KanbanTask::query()->where('project_id', $project->id)->count())->toBe(1);

    // Client approves preview
    $this->actingAs($client)
        ->postJson('/api/deliverables/'.$previewId.'/approve')
        ->assertOk()
        ->assertJsonPath('deliverable.status', Deliverable::STATUS_APPROVED)
        ->assertJsonPath('project.status', Project::STATUS_WAITING_FINAL);

    // Freelancer uploads final archive
    $finalFile = UploadedFile::fake()->create('kemasan-final.zip', 500, 'application/zip');
    $finalRes = $this->actingAs($freelancer)
        ->post('/api/projects/'.$project->id.'/deliverables', [
            'kind' => Deliverable::KIND_FINAL,
            'title' => 'File Final Kemasan',
            'file' => $finalFile,
        ], ['Accept' => 'application/json'])
        ->assertCreated();

    $finalId = (string) $finalRes->json('id');

    // Client is BLOCKED from downloading final before pelunasan
    $this->actingAs($client)
        ->get('/api/deliverables/'.$finalId.'/download')
        ->assertForbidden();

    // Client pays final -> final download unlocked!
    $this->actingAs($client)
        ->postJson('/api/projects/'.$project->id.'/payment/final')
        ->assertOk();

    $this->actingAs($client)
        ->get('/api/deliverables/'.$finalId.'/download')
        ->assertOk();
});
