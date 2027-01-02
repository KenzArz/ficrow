<?php

namespace App\Services\Ai;

use App\Models\Brief;
use App\Models\Candidate;
use App\Models\KanbanTask;
use App\Models\Message;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class AssistantAiService
{
    public function __construct(
        private readonly NvidiaClient $nvidiaClient,
        private readonly AiToolExecutor $toolExecutor,
    ) {}

    /**
     * @return array{
     *     userMessage: array<string, mixed>,
     *     aiMessage: array<string, mixed>,
     *     message: string,
     *     toolCalls: list<array{id: string, name: string, arguments: array<string, mixed>}>,
     *     brief: array<string, mixed>,
     *     candidates: list<array<string, mixed>>
     * }
     */
    public function chat(Brief $brief, User $user, string $content, ?string $candidateId = null): array
    {
        $userMessage = Message::query()->create([
            'room_id' => null,
            'brief_id' => $brief->id,
            'sender_type' => Message::SENDER_USER,
            'sender_id' => $user->id,
            'content' => trim($content),
            'image_url' => null,
            'candidate_id' => $candidateId,
        ]);

        $reply = $this->generateReply($brief, $user, trim($content), $candidateId);

        $executedToolCalls = [];
        foreach ($reply['toolCalls'] as $call) {
            $name = $call['name'];
            $args = $call['arguments'];

            if ($name === 'update_brief_draft' && isset($args['draft']) && is_array($args['draft'])) {
                $this->toolExecutor->updateBriefDraft($brief->id, $args['draft'], $user->id);
            } elseif ($name === 'recommend_freelancers') {
                $limit = isset($args['limit']) && is_numeric($args['limit']) ? (int) $args['limit'] : 4;
                $this->toolExecutor->recommendFreelancers($brief->id, min(max($limit, 1), 10), $user->id);
            }

            // send_offer is intentionally NEVER executed automatically; client confirmation is required.
            $executedToolCalls[] = [
                'id' => $call['id'],
                'name' => $name,
                'arguments' => [
                    ...$args,
                    'briefId' => $brief->id,
                ],
            ];
        }

        $aiMessage = Message::query()->create([
            'room_id' => null,
            'brief_id' => $brief->id,
            'sender_type' => Message::SENDER_AI,
            'sender_id' => null,
            'content' => $reply['message'],
            'image_url' => null,
            'candidate_id' => null,
        ]);

        $freshBrief = $brief->fresh() ?? $brief;
        $candidates = array_values(
            $freshBrief->candidates()
                ->orderByDesc('match_percentage')
                ->get()
                ->map(fn (Candidate $candidate): array => $candidate->toFrontendArray())
                ->all(),
        );

        return [
            'userMessage' => $userMessage->toFrontendArray(),
            'aiMessage' => $aiMessage->toFrontendArray(),
            'message' => $reply['message'],
            'toolCalls' => $executedToolCalls,
            'brief' => $freshBrief->toFrontendArray(),
            'candidates' => $candidates,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function recommendBoardTasks(Project $project, ?Carbon $now = null): array
    {
        $now ??= now();
        $tasks = $project->tasks()->orderBy('created_at')->get();
        $total = $tasks->count();
        $done = $tasks->where('status', KanbanTask::STATUS_DONE)->count();
        $percentage = $total === 0 ? 0 : (int) round(($done / $total) * 100);
        $openTasks = $tasks->where('status', '!=', KanbanTask::STATUS_DONE)->values();
        $items = [];

        $unresolvedRevision = $tasks->first(
            static fn (KanbanTask $task): bool => $task->revision_number !== null && ! $task->revision_resolved,
        );

        if ($unresolvedRevision instanceof KanbanTask) {
            $items[] = [
                'id' => 'revision-'.$unresolvedRevision->id,
                'tone' => 'warning',
                'title' => 'Selesaikan revisi terbuka',
                'detail' => sprintf(
                    'Tugas %s "%s" masih memiliki Revisi #%d yang belum selesai.',
                    $unresolvedRevision->code,
                    $unresolvedRevision->title,
                    (int) $unresolvedRevision->revision_number,
                ),
                'taskCode' => $unresolvedRevision->code,
            ];
        }

        $dueSoonTask = $openTasks
            ->filter(static fn (KanbanTask $task): bool => $task->due_date !== null)
            ->sortBy(static fn (KanbanTask $task): string => $task->due_date?->format('Y-m-d') ?? '9999-12-31')
            ->first();

        if ($dueSoonTask instanceof KanbanTask && $dueSoonTask->due_date !== null) {
            $remaining = max(0, (int) ceil($now->diffInDays($dueSoonTask->due_date->endOfDay(), false)));

            if ($remaining <= 3) {
                $items[] = [
                    'id' => 'due-'.$dueSoonTask->id,
                    'tone' => 'warning',
                    'title' => 'Tenggat sudah dekat',
                    'detail' => $remaining === 0
                        ? sprintf('Tugas %s "%s" sudah jatuh tempo atau tinggal kurang dari sehari.', $dueSoonTask->code, $dueSoonTask->title)
                        : sprintf('Tugas %s "%s" jatuh tempo dalam %d hari.', $dueSoonTask->code, $dueSoonTask->title, $remaining),
                    'taskCode' => $dueSoonTask->code,
                ];
            }
        }

        $highPriorityTask = $openTasks->first(
            static fn (KanbanTask $task): bool => $task->priority === KanbanTask::PRIORITY_HIGH
                && $task->status !== KanbanTask::STATUS_IN_PROGRESS,
        );

        if ($highPriorityTask instanceof KanbanTask) {
            $items[] = [
                'id' => 'priority-'.$highPriorityTask->id,
                'tone' => 'info',
                'title' => 'Prioritaskan tugas penting',
                'detail' => sprintf(
                    'Tugas %s "%s" berprioritas Tinggi dan masih berada di kolom %s.',
                    $highPriorityTask->code,
                    $highPriorityTask->title,
                    $highPriorityTask->status,
                ),
                'taskCode' => $highPriorityTask->code,
            ];
        }

        $inProgress = $tasks->where('status', KanbanTask::STATUS_IN_PROGRESS)->values();
        $todo = $tasks->where('status', KanbanTask::STATUS_TODO)->values();

        if ($inProgress->isEmpty() && $todo->isNotEmpty()) {
            /** @var KanbanTask $nextTask */
            $nextTask = $todo->first();
            $items[] = [
                'id' => 'start-'.$nextTask->id,
                'tone' => 'info',
                'title' => 'Mulai tugas berikutnya',
                'detail' => sprintf(
                    'Pindahkan %s "%s" ke In Progress agar alur kerja tetap berjalan.',
                    $nextTask->code,
                    $nextTask->title,
                ),
                'taskCode' => $nextTask->code,
            ];
        } elseif ($inProgress->count() >= 3) {
            $items[] = [
                'id' => 'wip-limit',
                'tone' => 'warning',
                'title' => 'Batasi pekerjaan berjalan',
                'detail' => sprintf(
                    'Ada %d tugas di In Progress. Selesaikan salah satu sebelum mengambil tugas baru.',
                    $inProgress->count(),
                ),
                'taskCode' => null,
            ];
        }

        if ($total === 0) {
            $items[] = [
                'id' => 'empty-board',
                'tone' => 'info',
                'title' => 'Papan masih kosong',
                'detail' => 'Tambahkan tugas pertama untuk mulai memantau progres proyek.',
                'taskCode' => null,
            ];
        } else {
            $items[] = [
                'id' => 'progress',
                'tone' => $percentage === 100 ? 'success' : 'info',
                'title' => $percentage === 100 ? 'Semua tugas selesai' : 'Ringkasan progres',
                'detail' => $percentage === 100
                    ? 'Seluruh tugas pada papan sudah berada di kolom Done.'
                    : sprintf(
                        '%d dari %d tugas selesai (%d%%). Fokus pada %d tugas yang masih terbuka.',
                        $done,
                        $total,
                        $percentage,
                        $openTasks->count(),
                    ),
                'taskCode' => null,
            ];
        }

        $summary = sprintf(
            'Papan "%s" memiliki %d tugas terbuka dan %d tugas selesai. Rekomendasi ini disusun dari data papan saat ini.',
            $project->title,
            $openTasks->count(),
            $done,
        );

        if ($this->nvidiaClient->isConfigured() && $total > 0) {
            $aiSummary = $this->nvidiaClient->chat([
                [
                    'role' => 'system',
                    'content' => 'Anda asisten manajemen proyek ficrow. Tulis ringkasan 1-2 kalimat berbahasa Indonesia yang jelas, ringkas, dan profesional berdasarkan metrik papan Kanban yang diberikan.',
                ],
                [
                    'role' => 'user',
                    'content' => json_encode([
                        'projectTitle' => $project->title,
                        'openTasks' => $openTasks->count(),
                        'doneTasks' => $done,
                        'items' => array_slice($items, 0, 4),
                    ], JSON_UNESCAPED_UNICODE) ?: $summary,
                ],
            ], [], 0.3);

            if ($aiSummary !== null && $aiSummary['content'] !== '') {
                $summary = $aiSummary['content'];
            }
        }

        return [
            'success' => true,
            'data' => [
                'projectId' => $project->id,
                'summary' => $summary,
                'items' => array_slice($items, 0, 4),
            ],
        ];
    }

    /**
     * @return array{message: string, toolCalls: list<array{id: string, name: string, arguments: array<string, mixed>}>}
     */
    private function generateReply(Brief $brief, User $user, string $content, ?string $candidateId): array
    {
        if ($this->nvidiaClient->isConfigured()) {
            $llmMessages = $this->buildLlmMessages($brief, $candidateId);
            $result = $this->nvidiaClient->chat($llmMessages, $this->assistantTools());

            if ($result !== null && ($result['content'] !== '' || $result['tool_calls'] !== [])) {
                $replyText = $result['content'];
                if ($replyText === '') {
                    $replyText = 'Baik, saya sudah memperbarui informasi sesuai permintaan Anda. Silakan periksa panel di sebelah kanan.';
                }

                return [
                    'message' => $replyText,
                    'toolCalls' => $result['tool_calls'],
                ];
            }
        }

        return $this->fallbackReply($brief, $content, $candidateId);
    }

    /**
     * @return list<array{role: string, content: string}>
     */
    private function buildLlmMessages(Brief $brief, ?string $candidateId): array
    {
        $systemPrompt = implode("\n", [
            'Anda adalah Asisten AI resmi platform marketplace freelancer ficrow.',
            'Tugas Anda membantu klien menyusun brief proyek 7 bagian (summary, scope, outOfScope, audience, estimate, deliverables, assets) dalam bahasa Indonesia yang rapi dan konkret.',
            'Gunakan tool `update_brief_draft` saat klien memberikan detail baru tentang proyek.',
            'Gunakan tool `recommend_freelancers` saat klien meminta rekomendasi freelancer atau setelah brief cukup jelas.',
            'Jangan pernah mengirim tawaran secara otomatis tanpa persetujuan klien. Jika klien ingin mengirim tawaran, panggil `send_offer` atau arahkan klien untuk mengonfirmasi di tab Kandidat.',
            'Draft brief saat ini: '.(json_encode($brief->toFrontendArray(), JSON_UNESCAPED_UNICODE) ?: '{}'),
        ]);

        if ($candidateId !== null) {
            $candidate = Candidate::query()->with(['freelancer.freelancerProfile'])->find($candidateId);
            if ($candidate !== null && $candidate->freelancer->freelancerProfile !== null) {
                $systemPrompt .= "\nKandidat yang sedang ditanyakan klien: ".(json_encode([
                    'fullName' => $candidate->freelancer->full_name,
                    'profile' => $candidate->freelancer->freelancerProfile->toFrontendArray(),
                    'matchPercentage' => $candidate->match_percentage,
                    'matchReason' => $candidate->match_reason,
                ], JSON_UNESCAPED_UNICODE) ?: '{}');
            }
        }

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
        ];

        $history = $brief->messages()->latest('created_at')->take(12)->get()->reverse()->values();
        foreach ($history as $item) {
            $messages[] = [
                'role' => $item->sender_type === Message::SENDER_AI ? 'assistant' : 'user',
                'content' => $item->content,
            ];
        }

        return $messages;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function assistantTools(): array
    {
        return [
            [
                'type' => 'function',
                'function' => [
                    'name' => 'update_brief_draft',
                    'description' => 'Memperbarui satu atau beberapa dari 7 bagian draft brief proyek.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'draft' => [
                                'type' => 'object',
                                'properties' => [
                                    'summary' => ['type' => ['string', 'null']],
                                    'scope' => ['type' => ['string', 'null']],
                                    'outOfScope' => ['type' => ['string', 'null']],
                                    'audience' => ['type' => ['string', 'null']],
                                    'estimate' => ['type' => ['string', 'null']],
                                    'deliverables' => ['type' => ['string', 'null']],
                                    'assets' => ['type' => ['string', 'null']],
                                ],
                            ],
                        ],
                        'required' => ['draft'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'recommend_freelancers',
                    'description' => 'Mencocokkan brief dengan daftar freelancer yang tersedia di database ficrow.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'limit' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 10],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'send_offer',
                    'description' => 'Menyiapkan usulan pengiriman tawaran ke freelancer (membutuhkan konfirmasi klien).',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'freelancerId' => ['type' => 'string'],
                            'title' => ['type' => 'string'],
                            'description' => ['type' => 'string'],
                            'amount' => ['type' => 'integer'],
                            'durationDays' => ['type' => 'integer'],
                        ],
                        'required' => ['freelancerId', 'title', 'amount', 'durationDays'],
                    ],
                ],
            ],
        ];
    }

    /**
     * @return array{message: string, toolCalls: list<array{id: string, name: string, arguments: array<string, mixed>}>}
     */
    private function fallbackReply(Brief $brief, string $content, ?string $candidateId): array
    {
        if ($candidateId !== null) {
            return [
                'message' => 'Saya sudah meninjau kandidat yang dilampirkan. Pertimbangkan kecocokan keahlian, harga mulai, dan ruang lingkup brief sebelum memilih kandidat.',
                'toolCalls' => [],
            ];
        }

        $lower = Str::lower($content);

        if (Str::contains($lower, ['rekomendasi', 'freelancer', 'kandidat', 'cocok'])) {
            return [
                'message' => 'Saya sudah mencocokkan brief Anda dengan daftar freelancer yang tersedia. Buka tab Kandidat untuk melihat skor kecocokan dan mengirim tawaran setelah Anda memilih.',
                'toolCalls' => [
                    [
                        'id' => (string) Str::uuid(),
                        'name' => 'recommend_freelancers',
                        'arguments' => ['limit' => 4],
                    ],
                ],
            ];
        }

        if (Str::contains($lower, ['tawaran', 'penawaran', 'kirim'])) {
            return [
                'message' => 'Pengiriman tawaran membutuhkan persetujuan Anda sebagai klien. Pilih kandidat di tab Kandidat, lalu konfirmasi melalui dialog Kirim Tawaran.',
                'toolCalls' => [
                    [
                        'id' => (string) Str::uuid(),
                        'name' => 'send_offer',
                        'arguments' => [],
                    ],
                ],
            ];
        }

        if (Str::contains($lower, ['brief', 'ringkasan', 'ruang lingkup', 'tujuan'])) {
            return [
                'message' => 'Baik, saya bantu rapikan draft brief. Periksa kembali bagian ringkasan, ruang lingkup, dan kriteria selesai di panel Draft brief.',
                'toolCalls' => [],
            ];
        }

        return [
            'message' => 'Baik, saya bantu susun kebutuhan proyek Anda. Lengkapi detail ruang lingkup, target audiens, dan estimasi anggaran agar draft brief semakin siap.',
            'toolCalls' => [],
        ];
    }
}
