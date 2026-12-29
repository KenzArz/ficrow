import aiResponsesJson from '@/data/aiResponses.json';
import {
    createOffer,
    getBriefById,
    getCandidates,
    getFreelancers,
    getUsers,
    updateBrief,
} from '@/services/dataService';
import type {
    AiChatResponse,
    AiToolCall,
    AiToolName,
    AiToolResponse,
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
