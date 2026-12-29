import briefsJson from '@/data/briefs.json';
import candidatesJson from '@/data/candidates.json';
import contractsJson from '@/data/contracts.json';
import freelancersJson from '@/data/freelancers.json';
import messagesJson from '@/data/messages.json';
import offersJson from '@/data/offers.json';
import projectsJson from '@/data/projects.json';
import roomsJson from '@/data/rooms.json';
import usersJson from '@/data/users.json';
import type {
    AppUser,
    Brief,
    BriefDraft,
    Candidate,
    Contract,
    Freelancer,
    Message,
    MessageSenderType,
    Offer,
    Project,
    Room,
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

function copy<T>(value: T): T {
    return structuredClone(value);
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
        projects.filter((project) => {
            if (filters?.clientId && project.clientId !== filters.clientId) {
                return false;
            }

            if (
                filters?.freelancerId &&
                project.freelancerId !== filters.freelancerId
            ) {
                return false;
            }

            return true;
        }),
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
