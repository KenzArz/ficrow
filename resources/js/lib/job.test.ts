import { describe, expect, it } from 'vitest';
import {
    addDaysToDateString,
    filterOpenJobs,
    getCategorySkills,
    getEffectiveApplicationStatus,
    getEffectiveJobStatus,
    getJobSnapshot,
    getJakartaDateString,
    getMatchingSkills,
    isClosesAtAfterToday,
    orderFreelancerAssistantJobs,
    parseClosesAtInput,
    validateApplicationInput,
    validateJobPostInput,
} from './job';
import type { Brief, JobApplication, JobPost } from '@/types/models';

const now = new Date('2027-01-01T20:00:00+07:00');

const baseJob: JobPost = {
    id: 'job',
    briefId: 'brief',
    clientId: 'client',
    title: 'Redesain UI/UX Portfolio',
    category: 'UI/UX Design',
    summary: 'Redesain portfolio untuk studi kasus.',
    skills: ['Figma', 'Design System', 'Desain Grafis'],
    budget: 1500000,
    durationDays: 14,
    closesAt: '2027-01-10T23:59:59+07:00',
    status: 'Terbuka',
    createdAt: '2026-12-30T09:00:00+07:00',
};

describe('job utilities', () => {
    it('derives effective job status from closesAt in Jakarta time', () => {
        expect(getEffectiveJobStatus(baseJob, now)).toBe('Terbuka');
        expect(
            getEffectiveJobStatus(
                { ...baseJob, closesAt: '2027-01-01T23:59:59+07:00' },
                now,
            ),
        ).toBe('Terbuka');
        expect(
            getEffectiveJobStatus(
                { ...baseJob, closesAt: '2026-12-31T23:59:59+07:00' },
                now,
            ),
        ).toBe('Ditutup');
        expect(
            getEffectiveJobStatus({ ...baseJob, status: 'Terisi' }, now),
        ).toBe('Terisi');
    });

    it('expires Terkirim applications after 36 hours', () => {
        const application: JobApplication = {
            id: 'application',
            jobId: 'job',
            freelancerId: 'freelancer',
            proposedAmount: 1000000,
            message: 'Saya siap mengerjakan.',
            status: 'Terkirim',
            roomId: null,
            createdAt: '2026-12-31T09:00:00+07:00',
        };

        expect(getEffectiveApplicationStatus(application, now)).toBe(
            'Terkirim',
        );
        expect(
            getEffectiveApplicationStatus(
                { ...application, createdAt: '2026-12-31T08:00:00+07:00' },
                now,
            ),
        ).toBe('Terkirim');
        expect(
            getEffectiveApplicationStatus(
                { ...application, createdAt: '2026-12-31T07:59:59+07:00' },
                now,
            ),
        ).toBe('Ditolak');
        expect(
            getEffectiveApplicationStatus(
                {
                    ...application,
                    status: 'Dibatalkan',
                    createdAt: '2026-12-01T00:00:00+07:00',
                },
                now,
            ),
        ).toBe('Dibatalkan');
    });

    it('parses closesAt date inputs at end of day Jakarta and validates forms', () => {
        expect(getJakartaDateString(now)).toBe('2027-01-01');
        expect(parseClosesAtInput('2027-01-10')).toBe(
            '2027-01-10T23:59:59+07:00',
        );
        expect(parseClosesAtInput('2027-02-30')).toBeNull();
        expect(isClosesAtAfterToday('2027-01-01', now)).toBe(false);
        expect(isClosesAtAfterToday('2027-01-02', now)).toBe(true);
        expect(addDaysToDateString('2027-01-01', 21)).toBe('2027-01-22');

        expect(
            validateJobPostInput(
                { budget: 0, durationDays: -1, closesAt: '2027-01-01' },
                now,
            ),
        ).toEqual({
            budget: 'Budget harus berupa bilangan bulat lebih dari 0.',
            durationDays: 'Durasi harus berupa bilangan bulat lebih dari 0.',
            closesAt: 'Batas lamaran harus setelah hari ini.',
        });
        expect(
            validateJobPostInput(
                { budget: 1000000, durationDays: 10, closesAt: '2027-01-05' },
                now,
            ),
        ).toEqual({});

        expect(
            validateApplicationInput({ proposedAmount: 0, message: '' }),
        ).toEqual({
            proposedAmount:
                'Harga yang diajukan harus berupa bilangan bulat lebih dari 0.',
        });
        expect(
            validateApplicationInput({
                proposedAmount: 500000,
                message: 'a'.repeat(501),
            }),
        ).toEqual({});
    });

    it('builds brief snapshot and category skills', () => {
        const brief: Brief = {
            id: 'brief',
            title: '  Website UMKM  ',
            clientId: 'client',
            category: 'Web Development',
            draft: {
                summary: '  Ringkasan proyek.  ',
                scope: null,
                outOfScope: null,
                audience: null,
                estimate: null,
                deliverables: null,
                assets: null,
            },
            createdAt: '',
            updatedAt: '',
        };

        expect(getJobSnapshot(brief)).toMatchObject({
            title: 'Website UMKM',
            category: 'Web Development',
            summary: 'Ringkasan proyek.',
        });
        expect(getJobSnapshot(brief).skills).toEqual(
            getCategorySkills('Web Development'),
        );
        expect(
            getMatchingSkills(baseJob.skills, ['Figma', 'Illustrator']),
        ).toEqual(['Figma']);
    });

    it('filters open jobs and maps desain grafis queries', () => {
        const jobs: JobPost[] = [
            baseJob,
            {
                ...baseJob,
                id: 'closed',
                status: 'Ditutup',
                title: 'Analisis Data Penjualan',
                category: 'Data Analysis',
                skills: ['SQL'],
            },
            {
                ...baseJob,
                id: 'video',
                title: 'Video Branding UMKM',
                category: 'Video Production',
                skills: ['Premiere Pro'],
            },
        ];

        expect(
            filterOpenJobs(jobs, { query: 'desain grafis', now }).map(
                (job) => job.id,
            ),
        ).toEqual(['job']);
        expect(
            filterOpenJobs(jobs, {
                query: '',
                category: 'desain grafis',
                now,
            }).map((job) => job.id),
        ).toEqual(['job']);
        expect(
            filterOpenJobs(jobs, { query: 'video', now }).map((job) => job.id),
        ).toEqual(['video']);
        expect(filterOpenJobs(jobs, { query: 'tidak ada', now })).toEqual([]);
        expect(
            filterOpenJobs(jobs, { query: '', minBudget: 2000000, now }),
        ).toEqual([]);
    });

    it('orders freelancer assistant jobs by accepted, viewed, and applied state', () => {
        const jobs = ['first', 'second', 'third', 'accepted'].map((id) => ({
            ...baseJob,
            id,
            title: id,
        }));
        const baseApplication: JobApplication = {
            id: 'application',
            jobId: 'third',
            freelancerId: 'freelancer',
            proposedAmount: 1000000,
            message: '',
            status: 'Terkirim',
            roomId: null,
            createdAt: '2026-12-31T09:00:00+07:00',
        };
        const applications = new Map<string, JobApplication>([
            ['third', baseApplication],
            [
                'accepted',
                {
                    ...baseApplication,
                    id: 'accepted-application',
                    jobId: 'accepted',
                    status: 'Diterima',
                    roomId: 'room',
                },
            ],
        ]);

        expect(
            orderFreelancerAssistantJobs(jobs, applications).map(
                (job) => job.id,
            ),
        ).toEqual(['accepted', 'third', 'first', 'second']);
        expect(
            orderFreelancerAssistantJobs(jobs, applications, ['second']).map(
                (job) => job.id,
            ),
        ).toEqual(['accepted', 'second', 'third', 'first']);
        expect(
            orderFreelancerAssistantJobs(jobs, applications, [
                'third',
                'second',
            ]).map((job) => job.id),
        ).toEqual(['accepted', 'third', 'second', 'first']);
    });
});
