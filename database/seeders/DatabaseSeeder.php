<?php

namespace Database\Seeders;

use App\Models\Brief;
use App\Models\Candidate;
use App\Models\Contract;
use App\Models\Deliverable;
use App\Models\FreelancerProfile;
use App\Models\KanbanTask;
use App\Models\Message;
use App\Models\Offer;
use App\Models\PaymentTransaction;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Models\Room;
use App\Models\TaskActivity;
use App\Models\TaskAttachment;
use App\Models\TaskChecklistItem;
use App\Models\TaskLink;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');

        /** @var list<array<string, mixed>> $users */
        $users = $this->loadJson('users.json');
        foreach ($users as $item) {
            $slug = Str::slug((string) $item['preferredName']);
            User::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'full_name' => (string) $item['fullName'],
                    'preferred_name' => (string) $item['preferredName'],
                    'role' => (string) $item['role'],
                    'avatar_url' => $item['avatarUrl'] !== null ? (string) $item['avatarUrl'] : null,
                    'email' => $slug.'@ficrow.test',
                    'email_verified_at' => now(),
                    'password' => $password,
                ],
            );
        }

        /** @var list<array<string, mixed>> $freelancers */
        $freelancers = $this->loadJson('freelancers.json');
        foreach ($freelancers as $item) {
            FreelancerProfile::query()->updateOrCreate(
                ['user_id' => (string) $item['id']],
                [
                    'title' => (string) $item['title'],
                    'price_from' => (int) $item['priceFrom'],
                    'rating' => (float) $item['rating'],
                    'review_count' => (int) $item['reviewCount'],
                    'project_count' => (int) $item['projectCount'],
                    'skills' => is_array($item['skills']) ? array_values($item['skills']) : [],
                    'bio' => (string) $item['bio'],
                ],
            );
        }

        /** @var list<array<string, mixed>> $briefs */
        $briefs = $this->loadJson('briefs.json');
        foreach ($briefs as $item) {
            /** @var array<string, mixed> $draft */
            $draft = is_array($item['draft']) ? $item['draft'] : [];
            $brief = Brief::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'client_id' => (string) $item['clientId'],
                    'title' => (string) $item['title'],
                    'category' => (string) $item['category'],
                    'status' => Brief::STATUS_DRAFT,
                    'summary' => $this->nullableString($draft['summary'] ?? null),
                    'scope' => $this->nullableString($draft['scope'] ?? null),
                    'out_of_scope' => $this->nullableString($draft['outOfScope'] ?? null),
                    'audience' => $this->nullableString($draft['audience'] ?? null),
                    'estimate' => $this->nullableString($draft['estimate'] ?? null),
                    'deliverables' => $this->nullableString($draft['deliverables'] ?? null),
                    'assets' => $this->nullableString($draft['assets'] ?? null),
                ],
            );

            $brief->created_at = Carbon::parse((string) $item['createdAt']);
            $brief->updated_at = Carbon::parse((string) $item['updatedAt']);
            $brief->saveQuietly();
        }

        /** @var list<array<string, mixed>> $candidates */
        $candidates = $this->loadJson('candidates.json');
        foreach ($candidates as $item) {
            Candidate::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'brief_id' => (string) $item['briefId'],
                    'freelancer_id' => (string) $item['freelancerId'],
                    'match_percentage' => (int) $item['matchPercentage'],
                    'match_reason' => (string) $item['matchReason'],
                    'status' => (string) $item['status'],
                ],
            );
        }

        /** @var list<array<string, mixed>> $projects */
        $projects = $this->loadJson('projects.json');
        foreach ($projects as $item) {
            $project = Project::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'brief_id' => $this->nullableString($item['briefId'] ?? null),
                    'client_id' => (string) $item['clientId'],
                    'freelancer_id' => (string) $item['freelancerId'],
                    'title' => (string) $item['title'],
                    'category' => (string) $item['category'],
                    'status' => (string) $item['status'],
                    'deadline' => (string) $item['deadline'],
                    'cover_image_url' => $this->nullableString($item['coverImageUrl'] ?? null),
                ],
            );

            $project->created_at = Carbon::parse((string) $item['createdAt']);
            $project->updated_at = Carbon::parse((string) $item['updatedAt']);
            $project->saveQuietly();
        }

        /** @var list<array<string, mixed>> $rooms */
        $rooms = $this->loadJson('rooms.json');
        foreach ($rooms as $item) {
            $unread = (int) ($item['unreadCount'] ?? 0);
            $room = Room::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'project_id' => $this->nullableString($item['projectId'] ?? null),
                    'client_id' => (string) $item['clientId'],
                    'freelancer_id' => (string) $item['freelancerId'],
                    'project_title' => (string) $item['projectTitle'],
                    'client_unread_count' => $unread,
                    'freelancer_unread_count' => $unread,
                    'last_message_at' => Carbon::parse((string) $item['lastMessageAt']),
                ],
            );

            $room->created_at = Carbon::parse((string) $item['createdAt']);
            $room->saveQuietly();
        }

        /** @var list<array<string, mixed>> $offers */
        $offers = $this->loadJson('offers.json');
        foreach ($offers as $item) {
            Offer::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'brief_id' => (string) $item['briefId'],
                    'client_id' => (string) $item['clientId'],
                    'freelancer_id' => (string) $item['freelancerId'],
                    'room_id' => $this->nullableString($item['roomId'] ?? null),
                    'title' => (string) $item['title'],
                    'description' => (string) $item['description'],
                    'category' => (string) $item['category'],
                    'amount' => (int) $item['amount'],
                    'duration_days' => (int) $item['durationDays'],
                    'status' => (string) $item['status'],
                    'sent_at' => Carbon::parse((string) $item['sentAt']),
                    'responded_at' => isset($item['respondedAt']) ? Carbon::parse((string) $item['respondedAt']) : null,
                ],
            );
        }

        /** @var list<array<string, mixed>> $messages */
        $messages = $this->loadJson('messages.json');
        foreach ($messages as $item) {
            $message = Message::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'room_id' => $this->nullableString($item['roomId'] ?? null),
                    'brief_id' => $this->nullableString($item['briefId'] ?? null),
                    'sender_type' => (string) $item['senderType'],
                    'sender_id' => $this->nullableString($item['senderId'] ?? null),
                    'content' => (string) $item['content'],
                    'image_url' => $this->nullableString($item['imageUrl'] ?? null),
                    'candidate_id' => $this->nullableString($item['candidateId'] ?? null),
                ],
            );

            $message->created_at = Carbon::parse((string) $item['createdAt']);
            $message->saveQuietly();
        }

        /** @var list<array<string, mixed>> $contracts */
        $contracts = $this->loadJson('contracts.json');
        foreach ($contracts as $item) {
            $contract = Contract::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'room_id' => (string) $item['roomId'],
                    'project_id' => (string) $item['projectId'],
                    'brief_id' => $this->nullableString($item['briefId'] ?? null),
                    'client_id' => (string) $item['clientId'],
                    'freelancer_id' => (string) $item['freelancerId'],
                    'title' => (string) $item['title'],
                    'category' => (string) $item['category'],
                    'status' => (string) $item['status'],
                    'client_approved' => (bool) $item['clientApproved'],
                    'freelancer_approved' => (bool) $item['freelancerApproved'],
                    'total_amount' => (int) $item['totalAmount'],
                    'duration_days' => (int) $item['durationDays'],
                    'target_date' => (string) $item['targetDate'],
                    'max_revisions' => (int) $item['maxRevisions'],
                    'additional_revision_fee' => (int) $item['additionalRevisionFee'],
                    'other_terms' => (string) $item['otherTerms'],
                ],
            );

            $contract->created_at = Carbon::parse((string) $item['createdAt']);
            $contract->saveQuietly();
        }

        /** @var list<array<string, mixed>> $tasks */
        $tasks = $this->loadJson('tasks.json');
        foreach ($tasks as $item) {
            $task = KanbanTask::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'project_id' => (string) $item['projectId'],
                    'assignee_id' => (string) $item['assigneeId'],
                    'code' => (string) $item['code'],
                    'title' => (string) $item['title'],
                    'description' => (string) ($item['description'] ?? ''),
                    'status' => (string) $item['status'],
                    'priority' => (string) $item['priority'],
                    'due_date' => $this->nullableString($item['dueDate'] ?? null),
                    'labels' => is_array($item['labels']) ? array_values($item['labels']) : [],
                    'revision_number' => isset($item['revisionNumber']) ? (int) $item['revisionNumber'] : null,
                    'revision_resolved' => (bool) ($item['revisionResolved'] ?? false),
                ],
            );

            $task->created_at = Carbon::parse((string) $item['createdAt']);
            $task->updated_at = Carbon::parse((string) $item['updatedAt']);
            $task->saveQuietly();

            /** @var list<array<string, mixed>> $checklist */
            $checklist = is_array($item['checklist'] ?? null) ? $item['checklist'] : [];
            foreach ($checklist as $position => $checkItem) {
                TaskChecklistItem::query()->updateOrCreate(
                    ['id' => (string) $checkItem['id']],
                    [
                        'task_id' => $task->id,
                        'text' => (string) $checkItem['text'],
                        'done' => (bool) $checkItem['done'],
                        'position' => $position,
                    ],
                );
            }

            /** @var list<array<string, mixed>> $links */
            $links = is_array($item['links'] ?? null) ? $item['links'] : [];
            foreach ($links as $linkItem) {
                TaskLink::query()->updateOrCreate(
                    ['id' => (string) $linkItem['id']],
                    [
                        'task_id' => $task->id,
                        'title' => (string) ($linkItem['title'] ?? ''),
                        'url' => (string) ($linkItem['url'] ?? ''),
                    ],
                );
            }

            /** @var list<array<string, mixed>> $attachments */
            $attachments = is_array($item['attachments'] ?? null) ? $item['attachments'] : [];
            foreach ($attachments as $attachmentItem) {
                TaskAttachment::query()->updateOrCreate(
                    ['id' => (string) $attachmentItem['id']],
                    [
                        'task_id' => $task->id,
                        'name' => (string) $attachmentItem['name'],
                        'kind' => (string) $attachmentItem['kind'],
                        'size' => (int) ($attachmentItem['size'] ?? 0),
                        'disk' => 'local',
                        'path' => null,
                        'url' => $this->nullableString($attachmentItem['url'] ?? null),
                    ],
                );
            }

            /** @var list<array<string, mixed>> $activities */
            $activities = is_array($item['activities'] ?? null) ? $item['activities'] : [];
            foreach ($activities as $activityItem) {
                TaskActivity::query()->updateOrCreate(
                    ['id' => (string) $activityItem['id']],
                    [
                        'task_id' => $task->id,
                        'actor_id' => (string) $activityItem['actorId'],
                        'action' => (string) $activityItem['action'],
                        'created_at' => Carbon::parse((string) $activityItem['createdAt']),
                    ],
                );
            }
        }

        /** @var list<array<string, mixed>> $deliverables */
        $deliverables = $this->loadJson('deliverables.json');
        foreach ($deliverables as $item) {
            $deliverable = Deliverable::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'project_id' => (string) $item['projectId'],
                    'kind' => (string) $item['kind'],
                    'version' => $this->nullableString($item['version'] ?? null),
                    'title' => (string) $item['title'],
                    'file_name' => (string) $item['fileName'],
                    'disk' => 'local',
                    'file_path' => null,
                    'file_url' => $this->nullableString($item['fileUrl'] ?? null),
                    'status' => $this->nullableString($item['status'] ?? null),
                ],
            );

            $deliverable->created_at = Carbon::parse((string) $item['createdAt']);
            $deliverable->saveQuietly();
        }

        /** @var list<array<string, mixed>> $payments */
        $payments = $this->loadJson('payments.json');
        foreach ($payments as $item) {
            $totalAmount = (int) $item['totalAmount'];
            $paidAmount = (int) $item['paidAmount'];
            $updatedAt = Carbon::parse((string) $item['updatedAt']);
            $dpAmount = (int) round($totalAmount * 0.4);

            $payment = ProjectPayment::query()->updateOrCreate(
                ['id' => (string) $item['id']],
                [
                    'project_id' => (string) $item['projectId'],
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'dp_paid_at' => $paidAmount >= $dpAmount && $totalAmount > 0 ? $updatedAt : null,
                    'final_paid_at' => $paidAmount >= $totalAmount && $totalAmount > 0 ? $updatedAt : null,
                ],
            );

            $payment->updated_at = $updatedAt;
            $payment->saveQuietly();

            $project = Project::query()->find($payment->project_id);
            if ($project !== null && $paidAmount > 0) {
                if ($paidAmount >= $dpAmount) {
                    PaymentTransaction::query()->updateOrCreate(
                        ['reference' => 'SEED-DP-'.$payment->id],
                        [
                            'project_payment_id' => $payment->id,
                            'payer_id' => $project->client_id,
                            'stage' => PaymentTransaction::STAGE_DP,
                            'amount' => $dpAmount,
                            'status' => PaymentTransaction::STATUS_PAID,
                            'provider' => 'escrow_seed',
                            'paid_at' => $updatedAt,
                        ],
                    );
                }

                if ($paidAmount >= $totalAmount) {
                    PaymentTransaction::query()->updateOrCreate(
                        ['reference' => 'SEED-FINAL-'.$payment->id],
                        [
                            'project_payment_id' => $payment->id,
                            'payer_id' => $project->client_id,
                            'stage' => PaymentTransaction::STAGE_FINAL,
                            'amount' => $totalAmount - $dpAmount,
                            'status' => PaymentTransaction::STATUS_PAID,
                            'provider' => 'escrow_seed',
                            'paid_at' => $updatedAt,
                        ],
                    );
                }
            }
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function loadJson(string $filename): array
    {
        $path = resource_path('js/data/'.$filename);
        $raw = file_get_contents($path);
        if ($raw === false) {
            return [];
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? array_values($decoded) : [];
    }

    private function nullableString(mixed $value): ?string
    {
        return is_string($value) ? $value : null;
    }
}
