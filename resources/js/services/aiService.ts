import aiResponsesJson from '@/data/aiResponses.json';
import {
    createOffer,
    getApplications,
    getBriefById,
    getCandidates,
    getFreelancers,
    getJobPosts,
    getProjectById,
    getTasksByProjectId,
    getUsers,
    updateBrief,
} from '@/services/dataService';
import { calculateDaysRemaining, formatCurrency } from '@/lib/format';
import { filterOpenJobs, getMatchingSkills } from '@/lib/job';
import { getKanbanProgress } from '@/lib/kanban';
import type {
    AiChatResponse,
    AiToolCall,
    AiToolName,
    AiToolResponse,
    ApplicantComparison,
    ApplicantComparisonItem,
    BoardRecommendation,
    BoardRecommendationItem,
    JobSearchToolResult,
} from '@/types/ai';
import type { Brief, BriefDraft, Offer } from '@/types/models';

type MockResponse = {
    message: string;
    toolCalls: Array<{
        name: AiToolName;
        arguments: Record<string, unknown>;
    }>;
};

type MockResponses = {
    default: MockResponse;
    responses: Array<MockResponse & { keywords: string[] }>;
};

const mockResponses = aiResponsesJson as unknown as MockResponses;
const draftKeys: Array<keyof BriefDraft> = [
    'summary',
    'scope',
    'outOfScope',
    'audience',
    'estimate',
    'deliverables',
    'assets',
];

export async function sendAssistantMessage(input: {
    briefId: string;
    message: string;
    candidateId?: string | null;
}): Promise<AiChatResponse> {
    if (input.candidateId) {
        return {
            message:
                'Saya sudah meninjau kandidat yang dilampirkan. Pertimbangkan kecocokan keahlian, harga mulai, dan ruang lingkup brief sebelum memilih kandidat.',
            toolCalls: [],
        };
    }

    const message = input.message.toLowerCase();
    const matched = mockResponses.responses.find((response) =>
        response.keywords.some((keyword) => message.includes(keyword)),
    );
    const response = matched ?? mockResponses.default;
    const toolCalls: AiToolCall[] = response.toolCalls.map((call) => ({
        id: crypto.randomUUID(),
        name: call.name,
        arguments: {
            ...call.arguments,
            briefId: input.briefId,
        },
    }));

    return {
        message: response.message,
        toolCalls,
    };
}

export async function updateBriefDraft(input: {
    briefId: string;
    draft: Partial<BriefDraft>;
}): Promise<AiToolResponse<{ brief: Brief }>> {
    const brief = await getBriefById(input.briefId);

    if (!brief) {
        return {
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: 'Brief tidak ditemukan.',
            },
        };
    }

    const entries = Object.entries(input.draft);

    if (entries.length === 0) {
        return {
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'Minimal satu bagian draft harus diisi.',
            },
        };
    }

    const details: Record<string, string> = {};

    for (const [key, value] of entries) {
        if (!draftKeys.includes(key as keyof BriefDraft)) {
            details[key] = 'Bagian draft tidak dikenal.';
            continue;
        }

        if (value !== null && typeof value !== 'string') {
            details[key] = 'Nilai bagian draft harus berupa teks atau null.';
            continue;
        }

        if (typeof value === 'string' && value.length > 4000) {
            details[key] = 'Teks bagian draft melebihi 4000 karakter.';
        }
    }

    if (Object.keys(details).length > 0) {
        return {
            success: false,
            error: {
                code: 'VALIDATION_FAILED',
                message: 'Data draft brief tidak valid.',
                details,
            },
        };
    }

    const updated = await updateBrief(input.briefId, {
        draft: input.draft,
    });

    if (!updated) {
        return {
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: 'Brief tidak ditemukan.',
            },
        };
    }

    return { success: true, data: { brief: updated } };
}

export async function recommendFreelancers(input: {
    briefId: string;
    limit?: number;
}): Promise<
    AiToolResponse<{
        briefId: string;
        freelancers: Array<{
            freelancerId: string;
            fullName: string;
            title: string;
            matchPercentage: number;
            matchReason: string;
            priceFrom: number;
            rating: number;
            reviewCount: number;
            projectCount: number;
            skills: string[];
        }>;
    }>
> {
    const brief = await getBriefById(input.briefId);

    if (!brief) {
        return {
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: 'Brief tidak ditemukan.',
            },
        };
    }

    const limit = input.limit ?? 4;

    if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
        return {
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'Limit harus berupa bilangan bulat 1 sampai 10.',
            },
        };
    }

    const [candidates, freelancers, users] = await Promise.all([
        getCandidates(input.briefId),
        getFreelancers(),
        getUsers(),
    ]);

    const freelancersList = candidates
        .map((candidate) => {
            const freelancer = freelancers.find(
                (item) => item.id === candidate.freelancerId,
            );
            const user = users.find(
                (item) => item.id === candidate.freelancerId,
            );

            if (!freelancer || !user) {
                return null;
            }

            return {
                freelancerId: freelancer.id,
                fullName: user.fullName,
                title: freelancer.title,
                matchPercentage: candidate.matchPercentage,
                matchReason: candidate.matchReason,
                priceFrom: freelancer.priceFrom,
                rating: freelancer.rating,
                reviewCount: freelancer.reviewCount,
                projectCount: freelancer.projectCount,
                skills: freelancer.skills,
            };
        })
        .filter((item) => item !== null)
        .sort((first, second) => second.matchPercentage - first.matchPercentage)
        .slice(0, limit);

    return {
        success: true,
        data: {
            briefId: input.briefId,
            freelancers: freelancersList,
        },
    };
}

export async function sendOffer(input: {
    briefId: string;
    clientId: string;
    freelancerId: string;
    title: string;
    description: string;
    amount: number;
    durationDays: number;
    approvedByClient: boolean;
}): Promise<AiToolResponse<{ offer: Offer }>> {
    const brief = await getBriefById(input.briefId);

    if (!brief) {
        return {
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: 'Brief tidak ditemukan.',
            },
        };
    }

    if (input.clientId !== brief.clientId) {
        return {
            success: false,
            error: {
                code: 'FORBIDDEN',
                message: 'Klien tidak memiliki akses ke brief ini.',
            },
        };
    }

    if (!input.approvedByClient) {
        return {
            success: false,
            error: {
                code: 'APPROVAL_REQUIRED',
                message: 'Tawaran membutuhkan persetujuan klien.',
            },
        };
    }

    const freelancers = await getFreelancers();

    if (
        !freelancers.some((freelancer) => freelancer.id === input.freelancerId)
    ) {
        return {
            success: false,
            error: {
                code: 'VALIDATION_FAILED',
                message: 'Freelancer tidak ditemukan pada data.',
                details: {
                    freelancerId: 'Freelancer harus berasal dari data.',
                },
            },
        };
    }

    const details: Record<string, string> = {};

    if (!input.title.trim()) {
        details.title = 'Judul tawaran wajib diisi.';
    }

    if (!input.description.trim()) {
        details.description = 'Deskripsi tawaran wajib diisi.';
    }

    if (!Number.isInteger(input.amount) || input.amount <= 0) {
        details.amount = 'Nominal harus berupa bilangan bulat positif.';
    }

    if (!Number.isInteger(input.durationDays) || input.durationDays <= 0) {
        details.durationDays = 'Durasi harus berupa bilangan bulat positif.';
    }

    if (Object.keys(details).length > 0) {
        return {
            success: false,
            error: {
                code: 'VALIDATION_FAILED',
                message: 'Data tawaran tidak valid.',
                details,
            },
        };
    }

    const offer = await createOffer({
        briefId: input.briefId,
        clientId: input.clientId,
        freelancerId: input.freelancerId,
        title: input.title.trim(),
        description: input.description.trim(),
        category: brief.category,
        amount: input.amount,
        durationDays: input.durationDays,
    });

    return { success: true, data: { offer } };
}

export async function searchOpenJobs(input: {
    query?: string;
    category?: string;
    minBudget?: number;
    now?: Date;
}): Promise<AiToolResponse<JobSearchToolResult>> {
    if (input.query !== undefined && typeof input.query !== 'string') {
        return {
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'Query pencarian lowongan harus berupa teks.',
            },
        };
    }

    if (input.category !== undefined && typeof input.category !== 'string') {
        return {
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'Kategori lowongan harus berupa teks.',
            },
        };
    }

    if (
        input.minBudget !== undefined &&
        (!Number.isInteger(input.minBudget) || input.minBudget < 0)
    ) {
        return {
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message:
                    'Minimal budget harus berupa bilangan bulat 0 atau lebih.',
            },
        };
    }

    const now = input.now ?? new Date();
    const query = input.query?.trim() ?? '';
    const category = input.category?.trim() || undefined;
    const jobs = await getJobPosts(undefined, now);
    const filteredJobs = filterOpenJobs(jobs, {
        query,
        ...(category ? { category } : {}),
        ...(input.minBudget !== undefined
            ? { minBudget: input.minBudget }
            : {}),
        now,
    });

    return {
        success: true,
        data: {
            query,
            count: filteredJobs.length,
            jobs: filteredJobs,
        },
    };
}

export async function compareApplicants(input: {
    jobId: string;
    clientId?: string;
    now?: Date;
}): Promise<AiToolResponse<ApplicantComparison>> {
    if (!input.jobId?.trim()) {
        return {
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'ID lowongan wajib diisi.',
            },
        };
    }

    const now = input.now ?? new Date();
    const jobs = await getJobPosts(undefined, now);
    const job = jobs.find((item) => item.id === input.jobId);

    if (!job) {
        return {
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: 'Lowongan tidak ditemukan.',
            },
        };
    }

    if (input.clientId && job.clientId !== input.clientId) {
        return {
            success: false,
            error: {
                code: 'FORBIDDEN',
                message: 'Klien tidak memiliki akses ke lowongan ini.',
            },
        };
    }

    const applicationsResult = await getApplications(
        {
            actorId: job.clientId,
            role: 'Klien',
            jobId: job.id,
        },
        now,
    );

    if (!applicationsResult.success) {
        return {
            success: false,
            error: applicationsResult.error,
        };
    }

    const [users, freelancers] = await Promise.all([
        getUsers(),
        getFreelancers(),
    ]);

    const applicants: ApplicantComparisonItem[] = applicationsResult.data
        .filter((application) => application.status === 'Terkirim')
        .map((application) => {
            const user = users.find(
                (item) => item.id === application.freelancerId,
            );
            const freelancer = freelancers.find(
                (item) => item.id === application.freelancerId,
            );

            if (!user || !freelancer) {
                return null;
            }

            return {
                applicationId: application.id,
                freelancerId: freelancer.id,
                fullName: user.fullName,
                avatarUrl: user.avatarUrl,
                title: freelancer.title,
                rating: freelancer.rating,
                reviewCount: freelancer.reviewCount,
                projectCount: freelancer.projectCount,
                skills: freelancer.skills,
                matchingSkills: getMatchingSkills(
                    job.skills,
                    freelancer.skills,
                ),
                proposedAmount: application.proposedAmount,
                message: application.message,
                createdAt: application.createdAt,
            };
        })
        .filter((item): item is ApplicantComparisonItem => item !== null)
        .sort((first, second) =>
            first.createdAt.localeCompare(second.createdAt),
        );

    const summary =
        applicants.length === 0
            ? 'Belum ada pelamar aktif untuk lowongan ini.'
            : `Terdapat ${applicants.length} pelamar aktif. Harga diajukan terendah ${formatCurrency(
                  Math.min(...applicants.map((item) => item.proposedAmount)),
              )} dan tertinggi ${formatCurrency(
                  Math.max(...applicants.map((item) => item.proposedAmount)),
              )}. Data ini hanya memuat lamaran berstatus Terkirim.`;

    return {
        success: true,
        data: {
            jobId: job.id,
            title: job.title,
            category: job.category,
            budget: job.budget,
            summary,
            applicants,
        },
    };
}

export async function recommendBoardTasks(input: {
    projectId: string;
    now?: Date;
}): Promise<AiToolResponse<BoardRecommendation>> {
    const [project, tasks] = await Promise.all([
        getProjectById(input.projectId),
        getTasksByProjectId(input.projectId),
    ]);

    if (!project) {
        return {
            success: false,
            error: {
                code: 'NOT_FOUND',
                message: 'Proyek tidak ditemukan.',
            },
        };
    }

    const now = input.now ?? new Date();
    const progress = getKanbanProgress(tasks);
    const openTasks = tasks.filter((task) => task.status !== 'Done');
    const items: BoardRecommendationItem[] = [];
    const unresolvedRevision = tasks.find(
        (task) => task.revisionNumber !== null && !task.revisionResolved,
    );

    if (unresolvedRevision) {
        items.push({
            id: `revision-${unresolvedRevision.id}`,
            tone: 'warning',
            title: 'Selesaikan revisi terbuka',
            detail: `Tugas ${unresolvedRevision.code} "${unresolvedRevision.title}" masih memiliki Revisi #${unresolvedRevision.revisionNumber} yang belum selesai.`,
            taskCode: unresolvedRevision.code,
        });
    }

    const dueSoonTask = openTasks
        .filter((task) => task.dueDate !== null)
        .sort((first, second) =>
            (first.dueDate ?? '').localeCompare(second.dueDate ?? ''),
        )[0];

    if (
        dueSoonTask?.dueDate &&
        calculateDaysRemaining(dueSoonTask.dueDate, now) <= 3
    ) {
        const remaining = calculateDaysRemaining(dueSoonTask.dueDate, now);

        items.push({
            id: `due-${dueSoonTask.id}`,
            tone: 'warning',
            title: 'Tenggat sudah dekat',
            detail:
                remaining === 0
                    ? `Tugas ${dueSoonTask.code} "${dueSoonTask.title}" sudah jatuh tempo atau tinggal kurang dari sehari.`
                    : `Tugas ${dueSoonTask.code} "${dueSoonTask.title}" jatuh tempo dalam ${remaining} hari.`,
            taskCode: dueSoonTask.code,
        });
    }

    const highPriorityTask = openTasks.find(
        (task) => task.priority === 'Tinggi' && task.status !== 'In Progress',
    );

    if (highPriorityTask) {
        items.push({
            id: `priority-${highPriorityTask.id}`,
            tone: 'info',
            title: 'Prioritaskan tugas penting',
            detail: `Tugas ${highPriorityTask.code} "${highPriorityTask.title}" berprioritas Tinggi dan masih berada di kolom ${highPriorityTask.status}.`,
            taskCode: highPriorityTask.code,
        });
    }

    const inProgress = tasks.filter((task) => task.status === 'In Progress');
    const todo = tasks.filter((task) => task.status === 'Todo');

    if (inProgress.length === 0 && todo.length > 0) {
        const nextTask = todo[0];

        items.push({
            id: `start-${nextTask.id}`,
            tone: 'info',
            title: 'Mulai tugas berikutnya',
            detail: `Pindahkan ${nextTask.code} "${nextTask.title}" ke In Progress agar alur kerja tetap berjalan.`,
            taskCode: nextTask.code,
        });
    } else if (inProgress.length >= 3) {
        items.push({
            id: 'wip-limit',
            tone: 'warning',
            title: 'Batasi pekerjaan berjalan',
            detail: `Ada ${inProgress.length} tugas di In Progress. Selesaikan salah satu sebelum mengambil tugas baru.`,
            taskCode: null,
        });
    }

    if (progress.total === 0) {
        items.push({
            id: 'empty-board',
            tone: 'info',
            title: 'Papan masih kosong',
            detail: 'Tambahkan tugas pertama untuk mulai memantau progres proyek.',
            taskCode: null,
        });
    } else {
        items.push({
            id: 'progress',
            tone: progress.percentage === 100 ? 'success' : 'info',
            title:
                progress.percentage === 100
                    ? 'Semua tugas selesai'
                    : 'Ringkasan progres',
            detail:
                progress.percentage === 100
                    ? 'Seluruh tugas pada papan sudah berada di kolom Done.'
                    : `${progress.done} dari ${progress.total} tugas selesai (${progress.percentage}%). Fokus pada ${openTasks.length} tugas yang masih terbuka.`,
            taskCode: null,
        });
    }

    return {
        success: true,
        data: {
            projectId: project.id,
            summary: `Papan "${project.title}" memiliki ${openTasks.length} tugas terbuka dan ${progress.done} tugas selesai. Rekomendasi ini disusun dari data papan saat ini.`,
            items: items.slice(0, 4),
        },
    };
}
