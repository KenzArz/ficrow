import type {
    AppUser,
    Deliverable,
    FinalDeliverable,
    KanbanTask,
    PreviewDeliverable,
    Project,
    ProjectPayment,
    TaskPriority,
    TaskStatus,
} from '@/types/models';

export const taskStatusOrder: TaskStatus[] = [
    'Backlog',
    'Todo',
    'In Progress',
    'Done',
];

export const taskPriorityOrder: TaskPriority[] = ['Rendah', 'Sedang', 'Tinggi'];
export const taskLabelPresets = [
    'Analisis',
    'Arsitektur Informasi',
    'Copywriting',
    'Data Cleaning',
    'Desain',
    'Discovery',
    'Dokumentasi',
    'Frontend',
    'Handoff',
    'Integrasi',
    'Integrasi Data',
    'Konten',
    'Laporan',
    'Metrik',
    'Prototyping',
    'QA',
    'Review',
    'Revisi',
    'Riset',
    'Serah Terima',
    'Strategi',
    'UI Design',
    'UI/UX',
    'Usability Test',
    'Visualisasi',
    'Wireframe',
];

export type TaskSort = 'revisi' | 'tenggat' | 'prioritas';

const priorityRank: Record<TaskPriority, number> = {
    Rendah: 0,
    Sedang: 1,
    Tinggi: 2,
};

export function sortKanbanTasks(
    tasks: KanbanTask[],
    sortBy: TaskSort,
): KanbanTask[] {
    const items = [...tasks];

    if (sortBy === 'tenggat') {
        return items.sort((first, second) => {
            if (!first.dueDate && !second.dueDate) {
                return 0;
            }

            if (!first.dueDate) {
                return 1;
            }

            if (!second.dueDate) {
                return -1;
            }

            return first.dueDate.localeCompare(second.dueDate);
        });
    }

    if (sortBy === 'prioritas') {
        return items.sort(
            (first, second) =>
                priorityRank[second.priority] - priorityRank[first.priority],
        );
    }

    return items.sort((first, second) => {
        const firstRevision = first.revisionNumber !== null;
        const secondRevision = second.revisionNumber !== null;

        if (firstRevision !== secondRevision) {
            return secondRevision ? 1 : -1;
        }

        if (first.revisionResolved !== second.revisionResolved) {
            return first.revisionResolved ? 1 : -1;
        }

        return first.createdAt.localeCompare(second.createdAt);
    });
}

export function getKanbanProgress(tasks: KanbanTask[]): {
    done: number;
    total: number;
    percentage: number;
} {
    const total = tasks.length;
    const done = tasks.filter((task) => task.status === 'Done').length;

    return {
        done,
        total,
        percentage: total === 0 ? 0 : Math.round((done / total) * 100),
    };
}

export function getTasksByStatus(
    tasks: KanbanTask[],
    status: TaskStatus,
): KanbanTask[] {
    return tasks.filter((task) => task.status === status);
}

export function getPaymentSummary(payment: ProjectPayment | null): {
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    percentage: number;
    isPaidOff: boolean;
} {
    if (!payment) {
        return {
            totalAmount: 0,
            paidAmount: 0,
            remainingAmount: 0,
            percentage: 0,
            isPaidOff: false,
        };
    }

    return {
        totalAmount: payment.totalAmount,
        paidAmount: payment.paidAmount,
        remainingAmount: Math.max(payment.totalAmount - payment.paidAmount, 0),
        percentage:
            payment.totalAmount > 0
                ? Math.round((payment.paidAmount / payment.totalAmount) * 100)
                : 0,
        isPaidOff:
            payment.totalAmount > 0 &&
            payment.paidAmount >= payment.totalAmount,
    };
}

export function getProjectAccess(
    user: AppUser | null,
    project: Project,
): 'edit' | 'view' | null {
    if (!user) {
        return null;
    }

    if (user.role === 'Klien' && project.clientId === user.id) {
        return 'view';
    }

    if (user.role === 'Freelancer' && project.freelancerId === user.id) {
        return 'edit';
    }

    return null;
}

export function nextTaskCode(tasks: KanbanTask[]): string {
    if (tasks.length === 0) {
        return 'T-01';
    }

    const firstMatch = tasks[0]?.code.match(/^([A-Z]+)-(\d+)$/);
    const prefix = firstMatch?.[1] ?? 'T';
    const highestNumber = tasks.reduce((highest, task) => {
        const match = task.code.match(new RegExp(`^${prefix}-(\\d+)$`));

        return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    return `${prefix}-${String(highestNumber + 1).padStart(2, '0')}`;
}

export function isPreviewDeliverable(
    deliverable: Deliverable,
): deliverable is PreviewDeliverable {
    return deliverable.kind === 'preview';
}

export function isFinalDeliverable(
    deliverable: Deliverable,
): deliverable is FinalDeliverable {
    return deliverable.kind === 'final';
}

export function validateTaskTitle(title: string): string | null {
    const trimmed = title.trim();

    if (trimmed.length === 0) {
        return 'Judul tugas wajib diisi.';
    }

    if (trimmed.length > 120) {
        return 'Judul tugas maksimal 120 karakter.';
    }

    return null;
}

export function validateTaskDueDate(
    dueDate: string | null,
    projectDeadline: string,
): string | null {
    if (!dueDate) {
        return null;
    }

    if (Number.isNaN(Date.parse(dueDate))) {
        return 'Tanggal tenggat tidak valid.';
    }

    if (dueDate > projectDeadline) {
        return 'Tenggat tugas tidak boleh melewati tenggat proyek.';
    }

    return null;
}
