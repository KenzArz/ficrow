<?php

namespace App\Services\Ai;

use App\Models\Brief;
use App\Models\Candidate;
use App\Models\FreelancerProfile;
use App\Models\Offer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AiToolExecutor
{
    /**
     * @param  array<string, mixed>  $draft
     * @return array<string, mixed>
     */
    public function updateBriefDraft(string $briefId, array $draft, ?string $actorUserId = null): array
    {
        $brief = Brief::query()->find($briefId);

        if ($brief === null) {
            return $this->error('NOT_FOUND', 'Brief tidak ditemukan.');
        }

        if ($actorUserId !== null && $brief->client_id !== $actorUserId) {
            return $this->error('FORBIDDEN', 'Klien tidak memiliki akses ke brief ini.');
        }

        if ($draft === []) {
            return $this->error('INVALID_INPUT', 'Minimal satu bagian draft harus diisi.');
        }

        $details = [];
        foreach ($draft as $key => $value) {
            if (! array_key_exists($key, Brief::DRAFT_FIELD_MAP)) {
                $details[$key] = 'Bagian draft tidak dikenal.';

                continue;
            }

            if ($value !== null && ! is_string($value)) {
                $details[$key] = 'Nilai bagian draft harus berupa teks atau null.';

                continue;
            }

            if (is_string($value) && mb_strlen($value) > 4000) {
                $details[$key] = 'Teks bagian draft melebihi 4000 karakter.';
            }
        }

        if ($details !== []) {
            return $this->error('VALIDATION_FAILED', 'Data draft brief tidak valid.', $details);
        }

        foreach ($draft as $key => $value) {
            $column = Brief::DRAFT_FIELD_MAP[$key];
            $brief->setAttribute($column, is_string($value) && trim($value) !== '' ? trim($value) : null);
        }

        $brief->save();

        return [
            'success' => true,
            'data' => [
                'brief' => $brief->toFrontendArray(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function recommendFreelancers(string $briefId, int $limit = 4, ?string $actorUserId = null): array
    {
        $brief = Brief::query()->find($briefId);

        if ($brief === null) {
            return $this->error('NOT_FOUND', 'Brief tidak ditemukan.');
        }

        if ($actorUserId !== null && $brief->client_id !== $actorUserId) {
            return $this->error('FORBIDDEN', 'Klien tidak memiliki akses ke brief ini.');
        }

        if ($limit < 1 || $limit > 10) {
            return $this->error('INVALID_INPUT', 'Limit harus berupa bilangan bulat 1 sampai 10.');
        }

        $existingCandidates = $brief->candidates()->get()->keyBy('freelancer_id');
        $profiles = FreelancerProfile::query()->with('user')->get();

        $briefHaystack = Str::lower(implode(' ', array_filter([
            $brief->title,
            $brief->category,
            $brief->summary,
            $brief->scope,
            $brief->deliverables,
        ])));

        $scored = [];

        foreach ($profiles as $profile) {
            $user = $profile->user;
            $existing = $existingCandidates->get($profile->user_id);

            if ($existing !== null) {
                $score = $existing->match_percentage;
                $reason = $existing->match_reason;
            } else {
                $score = $this->scoreFreelancer($briefHaystack, $brief->category, $profile);
                $reason = $this->buildMatchReason($brief, $profile);

                Candidate::query()->updateOrCreate(
                    [
                        'brief_id' => $brief->id,
                        'freelancer_id' => $profile->user_id,
                    ],
                    [
                        'match_percentage' => $score,
                        'match_reason' => $reason,
                        'status' => Candidate::STATUS_AVAILABLE,
                    ],
                );
            }

            $scored[] = [
                'freelancerId' => $profile->user_id,
                'fullName' => $user->full_name,
                'title' => $profile->title,
                'matchPercentage' => $score,
                'matchReason' => $reason,
                'priceFrom' => $profile->price_from,
                'rating' => round((float) $profile->rating, 1),
                'reviewCount' => $profile->review_count,
                'projectCount' => $profile->project_count,
                'skills' => $profile->skills,
            ];
        }

        usort(
            $scored,
            static fn (array $a, array $b): int => $b['matchPercentage'] <=> $a['matchPercentage'],
        );

        return [
            'success' => true,
            'data' => [
                'briefId' => $brief->id,
                'freelancers' => array_slice($scored, 0, $limit),
            ],
        ];
    }

    /**
     * @param  array{
     *     briefId: string,
     *     clientId: string,
     *     freelancerId: string,
     *     title: string,
     *     description: string,
     *     amount: int,
     *     durationDays: int,
     *     approvedByClient: bool
     * }  $input
     * @return array<string, mixed>
     */
    public function sendOffer(array $input): array
    {
        $brief = Brief::query()->find($input['briefId']);

        if ($brief === null) {
            return $this->error('NOT_FOUND', 'Brief tidak ditemukan.');
        }

        if ($input['clientId'] !== $brief->client_id) {
            return $this->error('FORBIDDEN', 'Klien tidak memiliki akses ke brief ini.');
        }

        if (! $input['approvedByClient']) {
            return $this->error('APPROVAL_REQUIRED', 'Tawaran membutuhkan persetujuan klien.');
        }

        if (! FreelancerProfile::query()->where('user_id', $input['freelancerId'])->exists()) {
            return $this->error('VALIDATION_FAILED', 'Freelancer tidak ditemukan pada data.', [
                'freelancerId' => 'Freelancer harus berasal dari data.',
            ]);
        }

        $details = [];
        if (trim($input['title']) === '') {
            $details['title'] = 'Judul tawaran wajib diisi.';
        }
        if (trim($input['description']) === '') {
            $details['description'] = 'Deskripsi tawaran wajib diisi.';
        }
        if ($input['amount'] <= 0) {
            $details['amount'] = 'Nominal harus berupa bilangan bulat positif.';
        }
        if ($input['durationDays'] <= 0) {
            $details['durationDays'] = 'Durasi harus berupa bilangan bulat positif.';
        }

        if ($details !== []) {
            return $this->error('VALIDATION_FAILED', 'Data tawaran tidak valid.', $details);
        }

        /** @var Offer $offer */
        $offer = DB::transaction(function () use ($input, $brief): Offer {
            $offer = Offer::query()->create([
                'brief_id' => $brief->id,
                'client_id' => $input['clientId'],
                'freelancer_id' => $input['freelancerId'],
                'title' => trim($input['title']),
                'description' => trim($input['description']),
                'category' => $brief->category,
                'amount' => $input['amount'],
                'duration_days' => $input['durationDays'],
                'status' => Offer::STATUS_PENDING,
                'sent_at' => now(),
                'responded_at' => null,
                'room_id' => null,
            ]);

            Candidate::query()
                ->where('brief_id', $brief->id)
                ->update(['status' => Candidate::STATUS_AVAILABLE]);

            Candidate::query()
                ->where('brief_id', $brief->id)
                ->where('freelancer_id', $input['freelancerId'])
                ->update(['status' => Candidate::STATUS_SELECTED]);

            return $offer;
        });

        return [
            'success' => true,
            'data' => [
                'offer' => $offer->toFrontendArray(),
            ],
        ];
    }

    private function scoreFreelancer(string $briefHaystack, string $category, FreelancerProfile $profile): int
    {
        $score = 68;
        $categoryLower = Str::lower($category);
        $titleLower = Str::lower($profile->title);

        if (
            (str_contains($categoryLower, 'web') && str_contains($titleLower, 'web')) ||
            (str_contains($categoryLower, 'ui/ux') && str_contains($titleLower, 'ui/ux')) ||
            (str_contains($categoryLower, 'design') && str_contains($titleLower, 'design')) ||
            (str_contains($categoryLower, 'video') && str_contains($titleLower, 'video'))
        ) {
            $score += 18;
        }

        foreach ($profile->skills as $skill) {
            if ($skill !== '' && str_contains($briefHaystack, Str::lower($skill))) {
                $score += 4;
            }
        }

        if ($profile->rating >= 4.8) {
            $score += 4;
        } elseif ($profile->rating >= 4.5) {
            $score += 2;
        }

        return min(max($score, 60), 98);
    }

    private function buildMatchReason(Brief $brief, FreelancerProfile $profile): string
    {
        $topSkills = implode(', ', array_slice($profile->skills, 0, 3));

        return sprintf(
            '%s dengan keahlian %s dan rating %.1f (%d proyek selesai) yang relevan untuk kebutuhan %s.',
            $profile->title,
            $topSkills !== '' ? $topSkills : $profile->title,
            $profile->rating,
            $profile->project_count,
            $brief->category,
        );
    }

    /**
     * @param  array<string, string>|null  $details
     * @return array<string, mixed>
     */
    private function error(string $code, string $message, ?array $details = null): array
    {
        $error = [
            'code' => $code,
            'message' => $message,
        ];

        if ($details !== null) {
            $error['details'] = $details;
        }

        return [
            'success' => false,
            'error' => $error,
        ];
    }
}
