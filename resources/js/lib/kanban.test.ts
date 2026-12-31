import { describe, expect, it } from 'vitest';
import {
    getKanbanProgress,
    getPaymentSummary,
    getProjectAccess,
    nextTaskCode,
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

function createTask(code: string, status: TaskStatus): KanbanTask {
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
});
