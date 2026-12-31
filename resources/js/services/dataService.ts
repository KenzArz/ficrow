import briefsJson from '@/data/briefs.json';
import candidatesJson from '@/data/candidates.json';
import contractsJson from '@/data/contracts.json';
import deliverablesJson from '@/data/deliverables.json';
import freelancersJson from '@/data/freelancers.json';
import messagesJson from '@/data/messages.json';
import offersJson from '@/data/offers.json';
import paymentsJson from '@/data/payments.json';
import projectsJson from '@/data/projects.json';
import roomsJson from '@/data/rooms.json';
import tasksJson from '@/data/tasks.json';
import usersJson from '@/data/users.json';
import { getKanbanProgress, nextTaskCode } from '@/lib/kanban';
import type {
    AppUser,
    Brief,
    BriefDraft,
    Candidate,
    Contract,
    Deliverable,
    Freelancer,
    KanbanTask,
    Message,
    MessageSenderType,
    Offer,
    Project,
    ProjectPayment,
    Room,
    TaskAttachment,
    TaskChecklistItem,
    TaskLink,
    TaskPriority,
    TaskStatus,
} from '@/types/models';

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

                return true;
            })
            .sort((first, second) =>
                first.createdAt.localeCompare(second.createdAt),
            ),
    );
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
    senderType: MessageSenderType;
    senderId: string | null;
    content: string;
    imageUrl?: string | null;
    candidateId?: string | null;
}): Promise<Message> {
    const createdAt = new Date().toISOString();
    const message: Message = {
        id: crypto.randomUUID(),
        roomId: input.roomId ?? null,
        briefId: input.briefId ?? null,
        senderType: input.senderType,
        senderId: input.senderId,
        content: input.content,
        imageUrl: input.imageUrl ?? null,
        candidateId: input.candidateId ?? null,
        createdAt,
    };

    messages = [...messages, message];

    if (message.roomId) {
        rooms = rooms.map((room) =>
            room.id === message.roomId
                ? { ...room, lastMessageAt: createdAt }
                : room,
        );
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
