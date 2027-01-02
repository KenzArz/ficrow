import briefsJson from '@/data/briefs.json';
import candidatesJson from '@/data/candidates.json';
import contractsJson from '@/data/contracts.json';
import deliverablesJson from '@/data/deliverables.json';
import freelancerChatsJson from '@/data/freelancerChats.json';
import freelancersJson from '@/data/freelancers.json';
import jobApplicationsJson from '@/data/jobApplications.json';
import jobChatMessagesJson from '@/data/jobChatMessages.json';
import jobPostsJson from '@/data/jobPosts.json';
import messagesJson from '@/data/messages.json';
import offersJson from '@/data/offers.json';
import paymentsJson from '@/data/payments.json';
import projectsJson from '@/data/projects.json';
import roomsJson from '@/data/rooms.json';
import tasksJson from '@/data/tasks.json';
import usersJson from '@/data/users.json';
import { getBriefProgress } from '@/lib/brief';
import {
    JOB_CHAT_MESSAGE_MAX_LENGTH,
    addDaysToDateString,
    getEffectiveApplicationStatus,
    getEffectiveJobStatus,
    getJakartaDateString,
    getJobSnapshot,
    parseClosesAtInput,
    validateApplicationInput,
    validateJobPostInput,
} from '@/lib/job';
import { getKanbanProgress, nextTaskCode } from '@/lib/kanban';
import { projectCoverImage } from '@/lib/media';
import { buildRoomPrdSections } from '@/lib/roomPrd';
import type {
    AppUser,
    Brief,
    BriefDraft,
    Candidate,
    Contract,
    Deliverable,
    Freelancer,
    FreelancerChat,
    JobApplication,
    JobChatMessage,
    JobPost,
    KanbanTask,
    Message,
    MessageSenderType,
    Offer,
    Project,
    ProjectPayment,
    Room,
    RoomPrd,
    TaskAttachment,
    TaskChecklistItem,
    TaskLink,
    TaskPriority,
    TaskStatus,
    UserRole,
} from '@/types/models';
import type { ServiceError, ServiceResult } from '@/types/service';

export const DEFAULT_BRIEF_ID = '4c8e128f-57b3-450c-9356-f590aadfca77';

let users = usersJson as unknown as AppUser[];
let freelancers = freelancersJson as unknown as Freelancer[];
let briefs = briefsJson as unknown as Brief[];
let candidates = candidatesJson as unknown as Candidate[];
let offers = offersJson as unknown as Offer[];
let projects = projectsJson as unknown as Project[];
let rooms = roomsJson as unknown as Room[];
let messages = messagesJson as unknown as Message[];
let contracts = contractsJson as unknown as Contract[];
let tasks = tasksJson as unknown as KanbanTask[];
let deliverables = deliverablesJson as unknown as Deliverable[];
let payments = paymentsJson as unknown as ProjectPayment[];
let jobPosts = jobPostsJson as unknown as JobPost[];
let jobApplications = jobApplicationsJson as unknown as JobApplication[];
let jobChatMessages = jobChatMessagesJson as unknown as JobChatMessage[];
let freelancerChats = freelancerChatsJson as unknown as FreelancerChat[];
let roomPrds: RoomPrd[] = [];

function copy<T>(value: T): T {
    return structuredClone(value);
}

function withTaskProgress(project: Project): Project {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);

    if (projectTasks.length === 0) {
        return project;
    }

    const progress = getKanbanProgress(projectTasks);

    return {
        ...project,
        progress: progress.done,
        taskTotal: progress.total,
    };
}

function buildRoomPrd(roomId: string, now: Date = new Date()): RoomPrd | null {
    const room = rooms.find((item) => item.id === roomId);

    if (!room) {
        return null;
    }

    const project = room.projectId
        ? (projects.find((item) => item.id === room.projectId) ?? null)
        : null;
    const brief = project?.briefId
        ? (briefs.find((item) => item.id === project.briefId) ?? null)
        : null;
    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const sections = buildRoomPrdSections({
        brief,
        project,
        messages: messages.filter((message) => message.roomId === room.id),
        usersById,
    });
    const title = brief?.title ?? project?.title ?? room.projectTitle;
    const category = brief?.category ?? project?.category ?? 'Umum';
    const briefId = brief?.id ?? null;
    const existing = roomPrds.find((item) => item.roomId === room.id);

    if (
        existing &&
        existing.title === title &&
        existing.category === category &&
        existing.briefId === briefId &&
        JSON.stringify(existing.sections) === JSON.stringify(sections)
    ) {
        return copy(existing);
    }

    const prd: RoomPrd = {
        id: existing?.id ?? crypto.randomUUID(),
        roomId: room.id,
        briefId,
        title,
        category,
        sections,
        updatedAt: now.toISOString(),
        updatedBy: 'ai',
    };

    roomPrds = existing
        ? roomPrds.map((item) => (item.id === existing.id ? prd : item))
        : [...roomPrds, prd];

    return copy(prd);
}

export async function getUsers(): Promise<AppUser[]> {
    return copy(users);
}

export async function getFreelancers(): Promise<Freelancer[]> {
    return copy(freelancers);
}

export async function getBriefs(): Promise<Brief[]> {
    return copy(
        [...briefs].sort((first, second) =>
            second.updatedAt.localeCompare(first.updatedAt),
        ),
    );
}

export async function getBriefById(briefId: string): Promise<Brief | null> {
    return copy(briefs.find((brief) => brief.id === briefId) ?? null);
}

export async function getCandidates(briefId: string): Promise<Candidate[]> {
    return copy(
        candidates.filter((candidate) => candidate.briefId === briefId),
    );
}

export async function getOffers(filters?: {
    clientId?: string;
    freelancerId?: string;
}): Promise<Offer[]> {
    return copy(
        offers.filter((offer) => {
            if (filters?.clientId && offer.clientId !== filters.clientId) {
                return false;
            }

            if (
                filters?.freelancerId &&
                offer.freelancerId !== filters.freelancerId
            ) {
                return false;
            }

            return true;
        }),
    );
}

export async function getProjects(filters?: {
    clientId?: string;
    freelancerId?: string;
}): Promise<Project[]> {
    return copy(
        projects
            .filter((project) => {
                if (
                    filters?.clientId &&
                    project.clientId !== filters.clientId
                ) {
                    return false;
                }

                if (
                    filters?.freelancerId &&
                    project.freelancerId !== filters.freelancerId
                ) {
                    return false;
                }

                return true;
            })
            .map(withTaskProgress),
    );
}

export async function getProjectById(
    projectId: string,
): Promise<Project | null> {
    const project = projects.find((item) => item.id === projectId);

    return project ? copy(withTaskProgress(project)) : null;
}

export async function getTasksByProjectId(
    projectId: string,
): Promise<KanbanTask[]> {
    return copy(tasks.filter((task) => task.projectId === projectId));
}

export async function getDeliverablesByProjectId(
    projectId: string,
): Promise<Deliverable[]> {
    return copy(
        deliverables
            .filter((deliverable) => deliverable.projectId === projectId)
            .sort((first, second) =>
                second.createdAt.localeCompare(first.createdAt),
            ),
    );
}

export async function getPaymentByProjectId(
    projectId: string,
): Promise<ProjectPayment | null> {
    return copy(
        payments.find((payment) => payment.projectId === projectId) ?? null,
    );
}

export async function getRoomById(roomId: string): Promise<Room | null> {
    return copy(rooms.find((room) => room.id === roomId) ?? null);
}

export async function getRoomPrdByRoomId(
    roomId: string,
    now: Date = new Date(),
): Promise<RoomPrd | null> {
    return buildRoomPrd(roomId, now);
}

export async function getRooms(filters?: { userId?: string }): Promise<Room[]> {
    return copy(
        rooms.filter((room) => {
            if (!filters?.userId) {
                return true;
            }

            return (
                room.clientId === filters.userId ||
                room.freelancerId === filters.userId
            );
        }),
    );
}

export async function getMessages(filters: {
    roomId?: string;
    briefId?: string;
    chatId?: string;
}): Promise<Message[]> {
    return copy(
        messages
            .filter((message) => {
                if (filters.roomId && message.roomId !== filters.roomId) {
                    return false;
                }

                if (filters.briefId && message.briefId !== filters.briefId) {
                    return false;
                }

                if (filters.chatId && message.chatId !== filters.chatId) {
                    return false;
                }

                return true;
            })
            .sort((first, second) =>
                first.createdAt.localeCompare(second.createdAt),
            ),
    );
}

export async function getFreelancerChats(
    freelancerId: string,
): Promise<FreelancerChat[]> {
    return copy(
        freelancerChats
            .filter((chat) => chat.freelancerId === freelancerId)
            .sort((first, second) =>
                second.updatedAt.localeCompare(first.updatedAt),
            ),
    );
}

export async function getFreelancerChatById(
    chatId: string,
    freelancerId: string,
): Promise<FreelancerChat | null> {
    return copy(
        freelancerChats.find(
            (chat) => chat.id === chatId && chat.freelancerId === freelancerId,
        ) ?? null,
    );
}

export async function createFreelancerChat(input: {
    freelancerId: string;
    title?: string;
}): Promise<FreelancerChat> {
    const createdAt = new Date().toISOString();
    const chat: FreelancerChat = {
        id: crypto.randomUUID(),
        freelancerId: input.freelancerId,
        title: input.title?.trim() || 'Chat Baru',
        createdAt,
        updatedAt: createdAt,
    };

    freelancerChats = [...freelancerChats, chat];

    return copy(chat);
}

export async function getContracts(): Promise<Contract[]> {
    return copy(contracts);
}

export async function getContractByRoomId(
    roomId: string,
): Promise<Contract | null> {
    return copy(
        contracts.find((contract) => contract.roomId === roomId) ?? null,
    );
}

export async function updateBrief(
    briefId: string,
    patch: {
        title?: string;
        category?: string;
        draft?: Partial<BriefDraft>;
    },
): Promise<Brief | null> {
    const brief = briefs.find((item) => item.id === briefId);

    if (!brief) {
        return null;
    }

    const updated: Brief = {
        ...brief,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.category !== undefined ? { category: patch.category } : {}),
        draft: {
            ...brief.draft,
            ...patch.draft,
        },
        updatedAt: new Date().toISOString(),
    };

    briefs = briefs.map((item) => (item.id === briefId ? updated : item));

    return copy(updated);
}

export async function selectCandidate(
    candidateId: string,
): Promise<Candidate | null> {
    const selected = candidates.find(
        (candidate) => candidate.id === candidateId,
    );

    if (!selected) {
        return null;
    }

    candidates = candidates.map((candidate) => {
        if (candidate.briefId !== selected.briefId) {
            return candidate;
        }

        return {
            ...candidate,
            status: candidate.id === candidateId ? 'terpilih' : 'tersedia',
        };
    });

    return copy(
        candidates.find((candidate) => candidate.id === candidateId) ??
            selected,
    );
}

export async function createOffer(
    input: Omit<Offer, 'id' | 'status' | 'sentAt' | 'respondedAt' | 'roomId'>,
): Promise<Offer> {
    const offer: Offer = {
        ...input,
        id: crypto.randomUUID(),
        status: 'Menunggu',
        sentAt: new Date().toISOString(),
        respondedAt: null,
        roomId: null,
    };

    offers = [...offers, offer];
    candidates = candidates.map((candidate) =>
        candidate.briefId === input.briefId
            ? {
                  ...candidate,
                  status:
                      candidate.freelancerId === input.freelancerId
                          ? 'terpilih'
                          : 'tersedia',
              }
            : candidate,
    );

    return copy(offer);
}

export async function updateOfferStatus(
    offerId: string,
    status: 'Diterima' | 'Ditolak',
): Promise<Offer | null> {
    const offer = offers.find((item) => item.id === offerId);

    if (!offer) {
        return null;
    }

    const updated: Offer = {
        ...offer,
        status,
        respondedAt: new Date().toISOString(),
    };

    offers = offers.map((item) => (item.id === offerId ? updated : item));

    return copy(updated);
}

export async function acceptOffer(
    offerId: string,
): Promise<{ offer: Offer; room: Room } | null> {
    const offer = offers.find((item) => item.id === offerId);

    if (!offer) {
        return null;
    }

    const now = new Date().toISOString();
    const project = projects.find(
        (item) =>
            item.briefId === offer.briefId &&
            item.clientId === offer.clientId &&
            item.freelancerId === offer.freelancerId,
    );
    let room = rooms.find(
        (item) =>
            item.id === offer.roomId ||
            (project && item.projectId === project.id) ||
            (item.clientId === offer.clientId &&
                item.freelancerId === offer.freelancerId &&
                item.projectTitle === offer.title),
    );

    if (!room) {
        room = {
            id: crypto.randomUUID(),
            projectId: project?.id ?? null,
            clientId: offer.clientId,
            freelancerId: offer.freelancerId,
            projectTitle: offer.title,
            unreadCount: 0,
            createdAt: now,
            lastMessageAt: now,
        };
        rooms = [...rooms, room];
    }

    const updated: Offer = {
        ...offer,
        status: 'Diterima',
        respondedAt: now,
        roomId: room.id,
    };

    offers = offers.map((item) => (item.id === offerId ? updated : item));

    return copy({ offer: updated, room });
}

export async function sendMessage(input: {
    roomId?: string | null;
    briefId?: string | null;
    chatId?: string | null;
    senderType: MessageSenderType;
    senderId: string | null;
    content: string;
    imageUrl?: string | null;
    candidateId?: string | null;
    jobIds?: string[];
}): Promise<Message> {
    const createdAt = new Date().toISOString();
    const message: Message = {
        id: crypto.randomUUID(),
        roomId: input.roomId ?? null,
        briefId: input.briefId ?? null,
        chatId: input.chatId ?? null,
        senderType: input.senderType,
        senderId: input.senderId,
        content: input.content,
        imageUrl: input.imageUrl ?? null,
        candidateId: input.candidateId ?? null,
        ...(input.jobIds !== undefined ? { jobIds: input.jobIds } : {}),
        createdAt,
    };

    messages = [...messages, message];

    if (message.roomId) {
        rooms = rooms.map((room) =>
            room.id === message.roomId
                ? { ...room, lastMessageAt: createdAt }
                : room,
        );
        buildRoomPrd(message.roomId, new Date(createdAt));
    }

    if (message.chatId) {
        freelancerChats = freelancerChats.map((chat) => {
            if (chat.id !== message.chatId) {
                return chat;
            }

            const title =
                chat.title === 'Chat Baru' && input.senderType === 'user'
                    ? input.content.trim().slice(0, 60) || chat.title
                    : chat.title;

            return { ...chat, title, updatedAt: createdAt };
        });
    }

    return copy(message);
}

export async function markRoomRead(roomId: string): Promise<Room | null> {
    const room = rooms.find((item) => item.id === roomId);

    if (!room) {
        return null;
    }

    const updated: Room = { ...room, unreadCount: 0 };
    rooms = rooms.map((item) => (item.id === roomId ? updated : item));

    return copy(updated);
}

export async function updateContract(
    contractId: string,
    patch: Partial<
        Pick<Contract, 'clientApproved' | 'freelancerApproved' | 'status'>
    >,
): Promise<Contract | null> {
    const contract = contracts.find((item) => item.id === contractId);

    if (!contract) {
        return null;
    }

    const updated: Contract = {
        ...contract,
        ...patch,
    };

    if (updated.clientApproved && updated.freelancerApproved) {
        updated.status = 'disepakati';
    }

    contracts = contracts.map((item) =>
        item.id === contractId ? updated : item,
    );

    return copy(updated);
}

export async function createTask(input: {
    projectId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    labels: string[];
    checklist: Array<Pick<TaskChecklistItem, 'text' | 'done'>>;
    attachments?: Array<Omit<TaskAttachment, 'id'>>;
    links?: Array<Omit<TaskLink, 'id'>>;
    assigneeId: string;
    actorId?: string;
}): Promise<KanbanTask | null> {
    const project = projects.find((item) => item.id === input.projectId);

    if (!project) {
        return null;
    }

    const now = new Date().toISOString();
    const projectTasks = tasks.filter(
        (task) => task.projectId === input.projectId,
    );
    const task: KanbanTask = {
        id: crypto.randomUUID(),
        projectId: input.projectId,
        code: nextTaskCode(projectTasks),
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        dueDate: input.dueDate,
        labels: input.labels,
        checklist: input.checklist.map((item) => ({
            id: crypto.randomUUID(),
            text: item.text,
            done: item.done,
        })),
        attachments: (input.attachments ?? []).map((item) => ({
            ...item,
            id: crypto.randomUUID(),
        })),
        links: (input.links ?? []).map((item) => ({
            ...item,
            id: crypto.randomUUID(),
        })),
        assigneeId: input.assigneeId,
        revisionNumber: null,
        revisionResolved: false,
        activities: [
            {
                id: crypto.randomUUID(),
                actorId: input.actorId ?? input.assigneeId,
                action: 'membuat tugas',
                createdAt: now,
            },
        ],
        createdAt: now,
        updatedAt: now,
    };

    tasks = [...tasks, task];

    return copy(task);
}

export async function updateTask(
    taskId: string,
    patch: Partial<
        Pick<
            KanbanTask,
            | 'title'
            | 'description'
            | 'status'
            | 'priority'
            | 'dueDate'
            | 'labels'
            | 'checklist'
            | 'attachments'
            | 'links'
            | 'revisionNumber'
            | 'revisionResolved'
        >
    >,
    actorId?: string,
): Promise<KanbanTask | null> {
    const task = tasks.find((item) => item.id === taskId);

    if (!task) {
        return null;
    }

    const now = new Date().toISOString();
    const statusChanged =
        patch.status !== undefined && patch.status !== task.status;
    const activities = statusChanged
        ? [
              ...task.activities,
              {
                  id: crypto.randomUUID(),
                  actorId: actorId ?? task.assigneeId,
                  action: `memindahkan ke ${patch.status ?? task.status}`,
                  createdAt: now,
              },
          ]
        : task.activities;
    const updated: KanbanTask = {
        ...task,
        ...patch,
        activities,
        updatedAt: now,
    };

    tasks = tasks.map((item) => (item.id === taskId ? updated : item));

    return copy(updated);
}

export async function moveTask(
    taskId: string,
    status: TaskStatus,
    actorId?: string,
): Promise<KanbanTask | null> {
    return updateTask(taskId, { status }, actorId);
}

export async function toggleTaskChecklistItem(
    taskId: string,
    itemId: string,
    done: boolean,
): Promise<KanbanTask | null> {
    const task = tasks.find((item) => item.id === taskId);

    if (!task) {
        return null;
    }

    const checklist = task.checklist.map((item) =>
        item.id === itemId ? { ...item, done } : item,
    );

    return updateTask(taskId, { checklist });
}

function serviceFailure<T>(
    code: ServiceError['code'],
    message: string,
    details?: Record<string, string>,
): ServiceResult<T> {
    return {
        success: false,
        error: details ? { code, message, details } : { code, message },
    };
}

export async function getJobPosts(
    filters?: { clientId?: string },
    now: Date = new Date(),
): Promise<JobPost[]> {
    return copy(
        jobPosts
            .filter(
                (job) =>
                    !filters?.clientId || job.clientId === filters.clientId,
            )
            .map((job) => ({
                ...job,
                status: getEffectiveJobStatus(job, now),
            }))
            .sort((first, second) =>
                second.createdAt.localeCompare(first.createdAt),
            ),
    );
}

export async function getJobPostById(
    jobId: string,
    actor: { userId: string; role: UserRole },
    now: Date = new Date(),
): Promise<ServiceResult<JobPost>> {
    const job = jobPosts.find((item) => item.id === jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    if (actor.role === 'Klien' && job.clientId !== actor.userId) {
        return serviceFailure(
            'FORBIDDEN',
            'Klien tidak memiliki akses ke lowongan ini.',
        );
    }

    return {
        success: true,
        data: copy({
            ...job,
            status: getEffectiveJobStatus(job, now),
        }),
    };
}

export async function createJobPost(
    input: {
        briefId: string;
        clientId: string;
        budget: number;
        durationDays: number;
        closesAt: string;
    },
    now: Date = new Date(),
): Promise<ServiceResult<JobPost>> {
    const brief = briefs.find((item) => item.id === input.briefId);

    if (!brief) {
        return serviceFailure('NOT_FOUND', 'Brief tidak ditemukan.');
    }

    if (brief.clientId !== input.clientId) {
        return serviceFailure(
            'FORBIDDEN',
            'Klien tidak memiliki akses ke brief ini.',
        );
    }

    if (getBriefProgress(brief) < 7) {
        return serviceFailure('VALIDATION_FAILED', 'Brief belum lengkap.', {
            brief: 'Lengkapi seluruh bagian brief sebelum membuka lowongan.',
        });
    }

    const errors = validateJobPostInput(input, now);

    if (Object.keys(errors).length > 0) {
        return serviceFailure(
            'VALIDATION_FAILED',
            'Data lowongan tidak valid.',
            errors,
        );
    }

    const closesAt = parseClosesAtInput(input.closesAt);

    if (!closesAt) {
        return serviceFailure(
            'VALIDATION_FAILED',
            'Data lowongan tidak valid.',
            { closesAt: 'Batas lamaran harus berupa tanggal yang valid.' },
        );
    }

    const snapshot = getJobSnapshot(brief);
    const job: JobPost = {
        id: crypto.randomUUID(),
        briefId: brief.id,
        clientId: brief.clientId,
        ...snapshot,
        budget: input.budget,
        durationDays: input.durationDays,
        closesAt,
        status: 'Terbuka',
        createdAt: now.toISOString(),
    };

    jobPosts = [...jobPosts, job];

    return { success: true, data: copy(job) };
}

export async function closeJobPost(
    jobId: string,
    clientId: string,
    now: Date = new Date(),
): Promise<ServiceResult<JobPost>> {
    const job = jobPosts.find((item) => item.id === jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    if (job.clientId !== clientId) {
        return serviceFailure(
            'FORBIDDEN',
            'Klien tidak memiliki akses ke lowongan ini.',
        );
    }

    const effectiveStatus = getEffectiveJobStatus(job, now);

    if (effectiveStatus !== 'Terbuka') {
        const message =
            effectiveStatus === 'Terisi'
                ? 'Lowongan sudah terisi.'
                : 'Lowongan sudah ditutup.';

        return serviceFailure('CONFLICT', message);
    }

    const updated: JobPost = { ...job, status: 'Ditutup' };
    jobPosts = jobPosts.map((item) => (item.id === jobId ? updated : item));

    return { success: true, data: copy(updated) };
}

export async function getApplications(
    input: {
        actorId: string;
        role: UserRole;
        jobId?: string;
    },
    now: Date = new Date(),
): Promise<ServiceResult<JobApplication[]>> {
    if (input.jobId) {
        const job = jobPosts.find((item) => item.id === input.jobId);

        if (!job) {
            return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
        }

        if (input.role === 'Klien' && job.clientId !== input.actorId) {
            return serviceFailure(
                'FORBIDDEN',
                'Klien tidak memiliki akses ke lowongan ini.',
            );
        }
    }

    const ownedJobIds = new Set(
        jobPosts
            .filter((job) => job.clientId === input.actorId)
            .map((job) => job.id),
    );

    const applications = jobApplications
        .filter((application) => {
            if (input.jobId && application.jobId !== input.jobId) {
                return false;
            }

            if (input.role === 'Klien') {
                return ownedJobIds.has(application.jobId);
            }

            return application.freelancerId === input.actorId;
        })
        .map((application) => ({
            ...application,
            status: getEffectiveApplicationStatus(application, now),
        }))
        .sort((first, second) =>
            second.createdAt.localeCompare(first.createdAt),
        );

    return { success: true, data: copy(applications) };
}

export async function createApplication(
    input: {
        jobId: string;
        freelancerId: string;
        proposedAmount: number;
        message?: string;
    },
    now: Date = new Date(),
): Promise<ServiceResult<JobApplication>> {
    const job = jobPosts.find((item) => item.id === input.jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    const freelancer = users.find((item) => item.id === input.freelancerId);

    if (!freelancer) {
        return serviceFailure('NOT_FOUND', 'Pengguna tidak ditemukan.');
    }

    if (freelancer.role !== 'Freelancer') {
        return serviceFailure(
            'FORBIDDEN',
            'Hanya freelancer yang dapat melamar lowongan.',
        );
    }

    const effectiveStatus = getEffectiveJobStatus(job, now);

    if (effectiveStatus !== 'Terbuka') {
        const message =
            effectiveStatus === 'Terisi'
                ? 'Lowongan sudah terisi.'
                : 'Lowongan sudah ditutup.';

        return serviceFailure('CONFLICT', message);
    }

    const alreadyApplied = jobApplications.some(
        (application) =>
            application.jobId === input.jobId &&
            application.freelancerId === input.freelancerId,
    );

    if (alreadyApplied) {
        return serviceFailure(
            'CONFLICT',
            'Anda sudah pernah melamar lowongan ini.',
        );
    }

    const errors = validateApplicationInput(input);

    if (Object.keys(errors).length > 0) {
        return serviceFailure(
            'VALIDATION_FAILED',
            'Data lamaran tidak valid.',
            errors,
        );
    }

    const application: JobApplication = {
        id: crypto.randomUUID(),
        jobId: job.id,
        freelancerId: freelancer.id,
        proposedAmount: input.proposedAmount,
        message: input.message?.trim() ?? '',
        status: 'Terkirim',
        roomId: null,
        createdAt: now.toISOString(),
    };

    jobApplications = [...jobApplications, application];

    return { success: true, data: copy(application) };
}

export async function cancelApplication(
    applicationId: string,
    freelancerId: string,
    now: Date = new Date(),
): Promise<ServiceResult<JobApplication>> {
    const application = jobApplications.find(
        (item) => item.id === applicationId,
    );

    if (!application) {
        return serviceFailure('NOT_FOUND', 'Lamaran tidak ditemukan.');
    }

    if (application.freelancerId !== freelancerId) {
        return serviceFailure(
            'FORBIDDEN',
            'Freelancer tidak memiliki akses ke lamaran ini.',
        );
    }

    if (getEffectiveApplicationStatus(application, now) !== 'Terkirim') {
        return serviceFailure('CONFLICT', 'Lamaran tidak dapat dibatalkan.');
    }

    const updated: JobApplication = {
        ...application,
        status: 'Dibatalkan',
    };
    jobApplications = jobApplications.map((item) =>
        item.id === applicationId ? updated : item,
    );

    return { success: true, data: copy(updated) };
}

export async function rejectApplication(
    applicationId: string,
    clientId: string,
    now: Date = new Date(),
): Promise<ServiceResult<JobApplication>> {
    const application = jobApplications.find(
        (item) => item.id === applicationId,
    );

    if (!application) {
        return serviceFailure('NOT_FOUND', 'Lamaran tidak ditemukan.');
    }

    const job = jobPosts.find((item) => item.id === application.jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    if (job.clientId !== clientId) {
        return serviceFailure(
            'FORBIDDEN',
            'Klien tidak memiliki akses ke lamaran ini.',
        );
    }

    const jobStatus = getEffectiveJobStatus(job, now);

    if (jobStatus !== 'Terbuka') {
        const message =
            jobStatus === 'Terisi'
                ? 'Lowongan sudah terisi.'
                : 'Lowongan sudah ditutup.';

        return serviceFailure('CONFLICT', message);
    }

    if (getEffectiveApplicationStatus(application, now) !== 'Terkirim') {
        return serviceFailure('CONFLICT', 'Lamaran tidak dapat ditolak.');
    }

    const updated: JobApplication = {
        ...application,
        status: 'Ditolak',
    };
    jobApplications = jobApplications.map((item) =>
        item.id === applicationId ? updated : item,
    );

    return { success: true, data: copy(updated) };
}

export async function acceptApplication(
    applicationId: string,
    clientId: string,
    now: Date = new Date(),
): Promise<
    ServiceResult<{
        application: JobApplication;
        room: Room;
        project: Project;
    }>
> {
    const application = jobApplications.find(
        (item) => item.id === applicationId,
    );

    if (!application) {
        return serviceFailure('NOT_FOUND', 'Lamaran tidak ditemukan.');
    }

    const job = jobPosts.find((item) => item.id === application.jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    if (job.clientId !== clientId) {
        return serviceFailure(
            'FORBIDDEN',
            'Klien tidak memiliki akses ke lamaran ini.',
        );
    }

    const jobStatus = getEffectiveJobStatus(job, now);

    if (jobStatus !== 'Terbuka') {
        const message =
            jobStatus === 'Terisi'
                ? 'Lowongan sudah terisi.'
                : 'Lowongan sudah ditutup.';

        return serviceFailure('CONFLICT', message);
    }

    if (getEffectiveApplicationStatus(application, now) !== 'Terkirim') {
        return serviceFailure('CONFLICT', 'Lamaran tidak dapat diterima.');
    }

    const nowIso = now.toISOString();
    let project = projects.find(
        (item) =>
            item.briefId === job.briefId &&
            item.clientId === job.clientId &&
            item.freelancerId === application.freelancerId,
    );

    if (!project) {
        project = {
            id: crypto.randomUUID(),
            briefId: job.briefId,
            clientId: job.clientId,
            freelancerId: application.freelancerId,
            title: job.title,
            category: job.category,
            status: 'Berjalan',
            deadline: addDaysToDateString(
                getJakartaDateString(now),
                job.durationDays,
            ),
            progress: null,
            taskTotal: null,
            coverImageUrl: projectCoverImage.url,
            createdAt: nowIso,
            updatedAt: nowIso,
        };
        projects = [...projects, project];
    }

    const existingRoom = rooms.find(
        (item) =>
            item.id === application.roomId ||
            item.projectId === project.id ||
            (item.clientId === job.clientId &&
                item.freelancerId === application.freelancerId &&
                item.projectTitle === job.title),
    );

    if (existingRoom && existingRoom.projectId === null) {
        const linkedRoom: Room = { ...existingRoom, projectId: project.id };
        rooms = rooms.map((item) =>
            item.id === existingRoom.id ? linkedRoom : item,
        );
    }

    let room =
        existingRoom && existingRoom.projectId === null
            ? { ...existingRoom, projectId: project.id }
            : existingRoom;

    if (!room) {
        room = {
            id: crypto.randomUUID(),
            projectId: project.id,
            clientId: job.clientId,
            freelancerId: application.freelancerId,
            projectTitle: job.title,
            unreadCount: 0,
            createdAt: nowIso,
            lastMessageAt: nowIso,
        };
        rooms = [...rooms, room];
    }

    const hasAiGreeting = messages.some(
        (item) => item.roomId === room.id && item.senderType === 'ai',
    );

    if (!hasAiGreeting) {
        messages = [
            ...messages,
            {
                id: crypto.randomUUID(),
                roomId: room.id,
                briefId: null,
                senderType: 'ai',
                senderId: null,
                content:
                    'Room ini dikelola AI. Saya sudah menyusun PRD awal dari brief klien dan lowongan ini. Tinjau pratinjaunya di tab PRD pada panel kanan.',
                imageUrl: null,
                createdAt: nowIso,
            },
        ];
    }

    buildRoomPrd(room.id, now);

    const acceptedApplication: JobApplication = {
        ...application,
        status: 'Diterima',
        roomId: room.id,
    };
    jobApplications = jobApplications.map((item) => {
        if (item.jobId !== job.id) {
            return item;
        }

        if (item.id === application.id) {
            return acceptedApplication;
        }

        if (item.status === 'Terkirim') {
            return { ...item, status: 'Ditolak' };
        }

        return item;
    });

    const updatedJob: JobPost = { ...job, status: 'Terisi' };
    jobPosts = jobPosts.map((item) => (item.id === job.id ? updatedJob : item));

    return {
        success: true,
        data: copy({
            application: acceptedApplication,
            room,
            project,
        }),
    };
}

export async function getJobChatMessages(input: {
    jobId: string;
    freelancerId?: string;
    actor: { userId: string; role: UserRole };
}): Promise<ServiceResult<JobChatMessage[]>> {
    const job = jobPosts.find((item) => item.id === input.jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    if (input.actor.role === 'Klien') {
        if (input.actor.userId !== job.clientId) {
            return serviceFailure(
                'FORBIDDEN',
                'Klien tidak memiliki akses ke percakapan ini.',
            );
        }
    } else if (
        input.freelancerId &&
        input.freelancerId !== input.actor.userId
    ) {
        return serviceFailure(
            'FORBIDDEN',
            'Freelancer tidak memiliki akses ke percakapan ini.',
        );
    }

    const freelancerId =
        input.actor.role === 'Freelancer'
            ? input.actor.userId
            : input.freelancerId;

    const messages = jobChatMessages
        .filter(
            (message) =>
                message.jobId === input.jobId &&
                (!freelancerId || message.freelancerId === freelancerId),
        )
        .sort((first, second) =>
            first.createdAt.localeCompare(second.createdAt),
        );

    return { success: true, data: copy(messages) };
}

export async function getFreelancerJobChatMessages(
    freelancerId: string,
): Promise<ServiceResult<JobChatMessage[]>> {
    const freelancer = users.find((item) => item.id === freelancerId);

    if (!freelancer) {
        return serviceFailure('NOT_FOUND', 'Pengguna tidak ditemukan.');
    }

    if (freelancer.role !== 'Freelancer') {
        return serviceFailure(
            'FORBIDDEN',
            'Hanya freelancer yang dapat melihat daftar chat ini.',
        );
    }

    const messages = jobChatMessages
        .filter((message) => message.freelancerId === freelancerId)
        .sort((first, second) =>
            first.createdAt.localeCompare(second.createdAt),
        );

    return { success: true, data: copy(messages) };
}

export async function sendJobChatMessage(
    input: {
        jobId: string;
        freelancerId: string;
        senderId: string;
        content: string;
    },
    now: Date = new Date(),
): Promise<ServiceResult<JobChatMessage>> {
    const job = jobPosts.find((item) => item.id === input.jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    const freelancer = users.find((item) => item.id === input.freelancerId);

    if (!freelancer) {
        return serviceFailure('NOT_FOUND', 'Freelancer tidak ditemukan.');
    }

    if (freelancer.role !== 'Freelancer') {
        return serviceFailure('VALIDATION_FAILED', 'Penerima tidak valid.', {
            freelancerId: 'Penerima harus freelancer.',
        });
    }

    const senderIsClient = input.senderId === job.clientId;
    const senderIsFreelancer = input.senderId === input.freelancerId;

    if (!senderIsClient && !senderIsFreelancer) {
        return serviceFailure(
            'FORBIDDEN',
            'Anda tidak memiliki akses ke percakapan ini.',
        );
    }

    const content =
        typeof input.content === 'string' ? input.content.trim() : '';

    if (!content) {
        return serviceFailure('VALIDATION_FAILED', 'Pesan tidak valid.', {
            content: 'Pesan wajib diisi.',
        });
    }

    if (content.length > JOB_CHAT_MESSAGE_MAX_LENGTH) {
        return serviceFailure('VALIDATION_FAILED', 'Pesan tidak valid.', {
            content: `Pesan maksimal ${JOB_CHAT_MESSAGE_MAX_LENGTH} karakter.`,
        });
    }

    const message: JobChatMessage = {
        id: crypto.randomUUID(),
        jobId: job.id,
        clientId: job.clientId,
        freelancerId: input.freelancerId,
        senderId: input.senderId,
        content,
        createdAt: now.toISOString(),
    };

    jobChatMessages = [...jobChatMessages, message];

    return { success: true, data: copy(message) };
}

export async function createJobRoom(
    input: {
        jobId: string;
        freelancerId: string;
        actorId: string;
        actorRole: UserRole;
    },
    now: Date = new Date(),
): Promise<ServiceResult<{ room: Room; project: Project }>> {
    const job = jobPosts.find((item) => item.id === input.jobId);

    if (!job) {
        return serviceFailure('NOT_FOUND', 'Lowongan tidak ditemukan.');
    }

    const freelancer = users.find((item) => item.id === input.freelancerId);

    if (!freelancer) {
        return serviceFailure('NOT_FOUND', 'Freelancer tidak ditemukan.');
    }

    if (freelancer.role !== 'Freelancer') {
        return serviceFailure('VALIDATION_FAILED', 'Penerima tidak valid.', {
            freelancerId: 'Penerima harus freelancer.',
        });
    }

    if (input.actorRole === 'Klien') {
        if (input.actorId !== job.clientId) {
            return serviceFailure(
                'FORBIDDEN',
                'Klien tidak memiliki akses ke lowongan ini.',
            );
        }
    } else if (
        input.actorRole !== 'Freelancer' ||
        input.actorId !== input.freelancerId
    ) {
        return serviceFailure(
            'FORBIDDEN',
            'Anda tidak memiliki akses ke percakapan ini.',
        );
    }

    const application = jobApplications.find(
        (item) =>
            item.jobId === job.id && item.freelancerId === input.freelancerId,
    );

    if (
        !application ||
        getEffectiveApplicationStatus(application, now) !== 'Diterima'
    ) {
        return serviceFailure(
            'CONFLICT',
            'Room hanya dapat dibuat setelah lamaran freelancer diterima.',
        );
    }

    const nowIso = now.toISOString();
    let project = projects.find(
        (item) =>
            item.briefId === job.briefId &&
            item.clientId === job.clientId &&
            item.freelancerId === input.freelancerId,
    );

    if (!project) {
        project = {
            id: crypto.randomUUID(),
            briefId: job.briefId,
            clientId: job.clientId,
            freelancerId: input.freelancerId,
            title: job.title,
            category: job.category,
            status: 'Berjalan',
            deadline: addDaysToDateString(
                getJakartaDateString(now),
                job.durationDays,
            ),
            progress: null,
            taskTotal: null,
            coverImageUrl: projectCoverImage.url,
            createdAt: nowIso,
            updatedAt: nowIso,
        };
        projects = [...projects, project];
    }

    const existingRoom = rooms.find(
        (item) =>
            (application.roomId !== null && item.id === application.roomId) ||
            item.projectId === project.id ||
            (item.clientId === job.clientId &&
                item.freelancerId === input.freelancerId &&
                item.projectTitle === job.title),
    );
    let room = existingRoom;

    if (room) {
        if (room.projectId === null) {
            const linkedRoom: Room = { ...room, projectId: project.id };
            rooms = rooms.map((item) =>
                item.id === linkedRoom.id ? linkedRoom : item,
            );
            room = linkedRoom;
        }
    } else {
        room = {
            id: crypto.randomUUID(),
            projectId: project.id,
            clientId: job.clientId,
            freelancerId: input.freelancerId,
            projectTitle: job.title,
            unreadCount: 0,
            createdAt: nowIso,
            lastMessageAt: nowIso,
        };
        rooms = [...rooms, room];
    }

    buildRoomPrd(room.id, now);

    return {
        success: true,
        data: copy({ room, project }),
    };
}

export async function payProjectFinal(
    projectId: string,
): Promise<ProjectPayment | null> {
    const payment = payments.find((item) => item.projectId === projectId);

    if (!payment) {
        return null;
    }

    const updated: ProjectPayment = {
        ...payment,
        paidAmount: payment.totalAmount,
        updatedAt: new Date().toISOString(),
    };

    payments = payments.map((item) =>
        item.id === payment.id ? updated : item,
    );

    return copy(updated);
}
