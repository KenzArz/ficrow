import { describe, expect, it } from 'vitest';
import {
    getKanbanProgress,
    getPaymentSummary,
    getProjectAccess,
    nextTaskCode,
    sortKanbanTasks,
    taskLabelPresets,
    validateTaskDueDate,
    validateTaskTitle,
} from './kanban';
import type {
    AppUser,
    KanbanTask,
    Project,
    ProjectPayment,
    TaskStatus,
} from '@/types/models';

function createTask(
    code: string,
    status: TaskStatus,
    overrides: Partial<KanbanTask> = {},
): KanbanTask {
    return {
        id: code,
        projectId: 'project',
        code,
        title: `Tugas ${code}`,
        description: '',
        status,
        priority: 'Sedang',
        dueDate: null,
        labels: [],
        checklist: [],
        attachments: [],
        assigneeId: 'freelancer',
        revisionNumber: null,
        revisionResolved: false,
        activities: [],
        createdAt: '',
        updatedAt: '',
        ...overrides,
    };
}

function createProject(): Project {
    return {
        id: 'project',
        briefId: null,
        clientId: 'client',
        freelancerId: 'freelancer',
        title: 'Proyek Uji',
        category: 'Web Development',
        status: 'Berjalan',
        deadline: '2027-01-31',
        progress: 1,
        taskTotal: 2,
        coverImageUrl: '',
        createdAt: '',
        updatedAt: '',
    };
}

function createPayment(payment: Partial<ProjectPayment> = {}): ProjectPayment {
    return {
        id: 'payment',
        projectId: 'project',
        totalAmount: 1000000,
        paidAmount: 400000,
        updatedAt: '',
        ...payment,
    };
}

describe('kanban helpers', () => {
    it('calculates progress from done tasks', () => {
        const tasks = [
            createTask('KR-01', 'Done'),
            createTask('KR-02', 'Done'),
            createTask('KR-03', 'Todo'),
        ];

        expect(getKanbanProgress(tasks)).toEqual({
            done: 2,
            total: 3,
            percentage: 67,
        });
        expect(getKanbanProgress([])).toEqual({
            done: 0,
            total: 0,
            percentage: 0,
        });
    });

    it('provides preset labels for tasks', () => {
        expect(taskLabelPresets).toContain('UI/UX');
        expect(taskLabelPresets).toContain('Frontend');
    });

    it('generates the next task code', () => {
        expect(
            nextTaskCode([
                createTask('KR-01', 'Done'),
                createTask('KR-07', 'Todo'),
            ]),
        ).toBe('KR-08');
        expect(nextTaskCode([])).toBe('T-01');
    });

    it('summarizes payment and final unlock status', () => {
        expect(getPaymentSummary(createPayment())).toEqual({
            totalAmount: 1000000,
            paidAmount: 400000,
            remainingAmount: 600000,
            percentage: 40,
            isPaidOff: false,
        });
        expect(
            getPaymentSummary(createPayment({ paidAmount: 1000000 })),
        ).toMatchObject({
            remainingAmount: 0,
            percentage: 100,
            isPaidOff: true,
        });
        expect(getPaymentSummary(null).isPaidOff).toBe(false);
    });

    it('grants edit access only to the assigned freelancer', () => {
        const project = createProject();
        const client: AppUser = {
            id: 'client',
            fullName: 'Klien Uji',
            preferredName: 'Klien',
            role: 'Klien',
            avatarUrl: '',
        };
        const freelancer: AppUser = {
            id: 'freelancer',
            fullName: 'Freelancer Uji',
            preferredName: 'Freelancer',
            role: 'Freelancer',
            avatarUrl: '',
        };
        const otherClient: AppUser = { ...client, id: 'other' };

        expect(getProjectAccess(client, project)).toBe('view');
        expect(getProjectAccess(freelancer, project)).toBe('edit');
        expect(getProjectAccess(otherClient, project)).toBeNull();
        expect(getProjectAccess(null, project)).toBeNull();
    });

    it('validates task input', () => {
        expect(validateTaskTitle('')).toBe('Judul tugas wajib diisi.');
        expect(validateTaskTitle('Tugas valid')).toBeNull();
        expect(validateTaskDueDate(null, '2027-01-31')).toBeNull();
        expect(validateTaskDueDate('2027-02-01', '2027-01-31')).toBe(
            'Tenggat tugas tidak boleh melewati tenggat proyek.',
        );
    });

    it('sorts tasks by revision, deadline, and priority', () => {
        const tasks = [
            createTask('KR-01', 'Todo', {
                priority: 'Rendah',
                dueDate: null,
                updatedAt: '2026-12-29T12:00:00+07:00',
            }),
            createTask('KR-02', 'Todo', {
                priority: 'Tinggi',
                dueDate: '2027-01-10',
                revisionNumber: 1,
                revisionResolved: false,
                updatedAt: '2026-12-29T08:00:00+07:00',
            }),
            createTask('KR-03', 'Todo', {
                priority: 'Sedang',
                dueDate: '2027-01-05',
                revisionNumber: 1,
                revisionResolved: true,
                updatedAt: '2026-12-29T10:00:00+07:00',
            }),
        ];

        expect(
            sortKanbanTasks(tasks, 'revisi').map((task) => task.code),
        ).toEqual(['KR-02', 'KR-03', 'KR-01']);
        expect(
            sortKanbanTasks(tasks, 'tenggat').map((task) => task.code),
        ).toEqual(['KR-03', 'KR-02', 'KR-01']);
        expect(
            sortKanbanTasks(tasks, 'prioritas').map((task) => task.code),
        ).toEqual(['KR-02', 'KR-03', 'KR-01']);
    });

    it('keeps tasks without revisions in creation order', () => {
        const tasks = [
            createTask('KR-01', 'Todo', {
                createdAt: '2026-12-01T08:00:00+07:00',
            }),
            createTask('KR-02', 'Todo', {
                createdAt: '2026-12-02T08:00:00+07:00',
            }),
        ];

        expect(
            sortKanbanTasks(tasks, 'revisi').map((task) => task.code),
        ).toEqual(['KR-01', 'KR-02']);
    });
});
