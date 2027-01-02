import { describe, expect, it } from 'vitest';
import {
    compareApplicants,
    recommendBoardTasks,
    recommendFreelancers,
    searchOpenJobs,
    sendAssistantMessage,
    sendOffer,
    updateBriefDraft,
} from './aiService';
import {
    acceptApplication,
    getBriefById,
    getJobPosts,
    getMessages,
    getTasksByProjectId,
} from './dataService';

const briefId = '4c8e128f-57b3-450c-9356-f590aadfca77';
const partialBriefId = '0c9b33ae-2897-4eb9-98d5-293b7af90463';
const clientId = 'd759ad96-e04e-4e74-838d-69a85d32dd61';
const freelancerId = 'ad8f1cdb-2c08-4ac3-9e71-82ed35f99b5f';

describe('aiService', () => {
    it('returns mock chat responses from JSON', async () => {
        const response = await sendAssistantMessage({
            briefId,
            message: 'Tolong beri rekomendasi freelancer.',
        });

        expect(response.message).toContain('merekomendasikan freelancer');
        expect(response.toolCalls[0]?.name).toBe('recommend_freelancers');
        expect(response.toolCalls[0]?.arguments.briefId).toBe(briefId);
    });

    it('returns mock chat guidance for opening a lowongan', async () => {
        const response = await sendAssistantMessage({
            briefId,
            message: 'Saya ingin buka lowongan.',
        });

        expect(response.message).toContain('Buka Lowongan');
        expect(response.toolCalls).toEqual([]);
    });

    it('recommends freelancers only from available data', async () => {
        const result = await recommendFreelancers({ briefId, limit: 2 });

        expect(result.success).toBe(true);

        if (result.success) {
            expect(result.data.freelancers).toHaveLength(2);
            expect(result.data.freelancers[0]?.freelancerId).toBe(
                'beef7e0b-72c7-46bd-a443-3080c4f66cb0',
            );
        }

        const missing = await recommendFreelancers({
            briefId: '00000000-0000-4000-8000-000000000000',
        });

        expect(missing.success).toBe(false);
    });

    it('validates and updates brief draft', async () => {
        const invalid = await updateBriefDraft({
            briefId: partialBriefId,
            draft: { unknown: 'x' } as never,
        });

        expect(invalid.success).toBe(false);

        const updated = await updateBriefDraft({
            briefId: partialBriefId,
            draft: { audience: 'Pemilik restoran dan pelanggan lokal.' },
        });

        expect(updated.success).toBe(true);
        expect((await getBriefById(partialBriefId))?.draft.audience).toBe(
            'Pemilik restoran dan pelanggan lokal.',
        );
    });

    it('builds mock board recommendations from project tasks', async () => {
        const projectId = '35db408d-759b-4ffe-a3f6-ceea847b5d86';
        const result = await recommendBoardTasks({
            projectId,
            now: new Date('2026-12-30T10:00:00+07:00'),
        });

        expect(result.success).toBe(true);

        if (result.success) {
            expect(result.data.items.length).toBeGreaterThan(0);
            expect(
                result.data.items.some((item) => item.title.includes('revisi')),
            ).toBe(true);

            const tasks = await getTasksByProjectId(projectId);
            const codes = tasks.map((task) => task.code);

            for (const item of result.data.items) {
                if (item.taskCode) {
                    expect(codes).toContain(item.taskCode);
                }
            }
        }

        const missing = await recommendBoardTasks({
            projectId: '00000000-0000-4000-8000-000000000000',
        });

        expect(missing.success).toBe(false);
    });

    it('searches open jobs from data and maps desain grafis queries', async () => {
        const now = new Date('2027-01-01T20:00:00+07:00');
        const designJobs = await searchOpenJobs({
            query: 'carikan job desain grafis yang sedang buka',
            now,
        });

        expect(designJobs.success).toBe(true);

        if (designJobs.success) {
            expect(designJobs.data.count).toBe(2);
            expect(new Set(designJobs.data.jobs.map((job) => job.id))).toEqual(
                new Set([
                    '38b85336-8a33-47fd-96fc-a61d26eecf26',
                    'aecc4142-30a1-49bf-869f-71a71cd05f95',
                ]),
            );
            expect(
                designJobs.data.jobs.every((job) => job.status === 'Terbuka'),
            ).toBe(true);
        }

        const categoryJobs = await searchOpenJobs({
            query: '',
            category: 'Desain Grafis',
            now,
        });

        expect(categoryJobs.success).toBe(true);
        if (categoryJobs.success) {
            expect(categoryJobs.data.count).toBe(2);
        }

        const webJobs = await searchOpenJobs({ query: 'web', now });

        expect(webJobs.success).toBe(true);
        if (webJobs.success) {
            expect(webJobs.data.jobs.map((job) => job.id)).toEqual([
                '43c8811b-30fb-472f-8a5c-c00fad2214b6',
            ]);
        }

        const expiredWebJobs = await searchOpenJobs({
            query: 'web',
            now: new Date('2027-01-21T10:00:00+07:00'),
        });

        expect(expiredWebJobs.success).toBe(true);
        if (expiredWebJobs.success) {
            expect(expiredWebJobs.data.jobs).toEqual([]);
        }

        const withBudget = await searchOpenJobs({
            query: '',
            minBudget: 1600000,
            now,
        });

        expect(withBudget.success).toBe(true);
        if (withBudget.success) {
            expect(withBudget.data.jobs).toHaveLength(2);
            expect(
                withBudget.data.jobs.every((job) => job.budget >= 1600000),
            ).toBe(true);
        }

        const contentJobs = await searchOpenJobs({ query: 'konten', now });

        expect(contentJobs.success).toBe(true);
        if (contentJobs.success) {
            expect(contentJobs.data.jobs).toHaveLength(1);
            expect(contentJobs.data.jobs[0]?.title).toContain(
                'Kampanye Konten',
            );
            expect(
                (contentJobs.data.jobs[0]?.description ?? '').length,
            ).toBeGreaterThan(300);
        }

        const empty = await searchOpenJobs({ query: 'tidak ada', now });

        expect(empty.success).toBe(true);
        if (empty.success) {
            expect(empty.data.count).toBe(0);
            expect(empty.data.jobs).toEqual([]);
        }

        const invalidBudget = await searchOpenJobs({
            query: 'web',
            minBudget: -1,
            now,
        });

        expect(invalidBudget.success).toBe(false);
        if (!invalidBudget.success) {
            expect(invalidBudget.error.code).toBe('INVALID_INPUT');
        }
    });

    it('compares only active applicants with factual data and ownership checks', async () => {
        const now = new Date('2027-01-01T20:00:00+07:00');
        const result = await compareApplicants({
            jobId: '43c8811b-30fb-472f-8a5c-c00fad2214b6',
            clientId,
            now,
        });

        expect(result.success).toBe(true);

        if (result.success) {
            expect(result.data.applicants).toHaveLength(3);
            expect(result.data.applicants[0]).toMatchObject({
                fullName: 'Raika Pratama',
                proposedAmount: 1900000,
            });
            expect(result.data.applicants[0]?.matchingSkills).toContain(
                'Next.js',
            );
            expect(result.data.applicants[1]).toMatchObject({
                fullName: 'Abdul Halim',
                proposedAmount: 2000000,
            });
            expect(result.data.applicants[1]?.matchingSkills).toEqual([
                'Next.js',
                'Laravel',
            ]);
            expect(result.data.applicants[2]).toMatchObject({
                fullName: 'Nadia Putri',
                proposedAmount: 1700000,
                matchingSkills: [],
            });
            expect(result.data.summary).toContain('3 pelamar aktif');
        }

        const expired = await compareApplicants({
            jobId: '43c8811b-30fb-472f-8a5c-c00fad2214b6',
            clientId,
            now: new Date('2027-01-03T20:00:00+07:00'),
        });

        expect(expired.success).toBe(true);
        if (expired.success) {
            expect(expired.data.applicants).toEqual([]);
            expect(expired.data.summary).toBe(
                'Belum ada pelamar aktif untuk lowongan ini.',
            );
        }

        const closedWithActive = await compareApplicants({
            jobId: '0fe94628-0792-4f41-97a5-19480f3b762d',
            clientId,
            now,
        });

        expect(closedWithActive.success).toBe(true);
        if (closedWithActive.success) {
            expect(closedWithActive.data.applicants).toHaveLength(1);
        }

        const mixedStatuses = await compareApplicants({
            jobId: 'aecc4142-30a1-49bf-869f-71a71cd05f95',
            clientId,
            now,
        });

        expect(mixedStatuses.success).toBe(true);
        if (mixedStatuses.success) {
            expect(
                mixedStatuses.data.applicants.map((item) => item.fullName),
            ).toEqual(['Nadia Putri']);
        }

        const noApplicants = await compareApplicants({
            jobId: '38b85336-8a33-47fd-96fc-a61d26eecf26',
            clientId: '9baabd7e-1f14-4d30-8364-a537f970992b',
            now,
        });

        expect(noApplicants.success).toBe(true);
        if (noApplicants.success) {
            expect(noApplicants.data.applicants).toEqual([]);
        }

        const forbidden = await compareApplicants({
            jobId: '43c8811b-30fb-472f-8a5c-c00fad2214b6',
            clientId: '9baabd7e-1f14-4d30-8364-a537f970992b',
            now,
        });

        expect(forbidden.success).toBe(false);
        if (!forbidden.success) {
            expect(forbidden.error.code).toBe('FORBIDDEN');
        }

        const missing = await compareApplicants({
            jobId: '00000000-0000-4000-8000-000000000000',
            clientId,
            now,
        });

        expect(missing.success).toBe(false);
        if (!missing.success) {
            expect(missing.error.code).toBe('NOT_FOUND');
        }
    });

    it('requires client approval before sending an offer', async () => {
        const unapproved = await sendOffer({
            briefId,
            clientId,
            freelancerId,
            title: 'Website Dokumentasi UMKM Kerajinan',
            description: 'Pembuatan website dokumentasi.',
            amount: 500000,
            durationDays: 21,
            approvedByClient: false,
        });

        expect(unapproved.success).toBe(false);

        if (!unapproved.success) {
            expect(unapproved.error.code).toBe('APPROVAL_REQUIRED');
        }

        const approved = await sendOffer({
            briefId,
            clientId,
            freelancerId,
            title: 'Website Dokumentasi UMKM Kerajinan',
            description: 'Pembuatan website dokumentasi.',
            amount: 500000,
            durationDays: 21,
            approvedByClient: true,
        });

        expect(approved.success).toBe(true);
    });

    it('excludes accepted jobs from new searches while keeping them in previous chats', async () => {
        const now = new Date('2027-01-01T20:00:00+07:00');
        const accepted = await acceptApplication(
            '01bff3fc-2d2e-4240-9863-e47c2b9c0ff9',
            clientId,
            now,
        );

        expect(accepted.success).toBe(true);

        const newSearch = await searchOpenJobs({ query: 'web', now });
        expect(newSearch.success).toBe(true);
        if (newSearch.success) {
            expect(
                newSearch.data.jobs.some(
                    (job) => job.id === '43c8811b-30fb-472f-8a5c-c00fad2214b6',
                ),
            ).toBe(false);
        }

        const previousChatMessages = await getMessages({
            chatId: 'c60deb33-e9b3-4ce2-b8ad-4c703151f584',
        });
        const previousAiMessage = previousChatMessages.find(
            (message) => message.senderType === 'ai',
        );
        expect(previousAiMessage?.jobIds).toContain(
            '43c8811b-30fb-472f-8a5c-c00fad2214b6',
        );

        const jobs = await getJobPosts(undefined, now);
        expect(
            jobs.find(
                (job) => job.id === '43c8811b-30fb-472f-8a5c-c00fad2214b6',
            )?.status,
        ).toBe('Terisi');
    });
});
