export type UserRole = 'Klien' | 'Freelancer';

export type AppUser = {
    id: string;
    fullName: string;
    preferredName: string;
    role: UserRole;
    avatarUrl: string;
};

export type Freelancer = {
    id: string;
    title: string;
    priceFrom: number;
    rating: number;
    reviewCount: number;
    projectCount: number;
    skills: string[];
    bio: string;
};

export type BriefDraft = {
    summary: string | null;
    scope: string | null;
    outOfScope: string | null;
    audience: string | null;
    estimate: string | null;
    deliverables: string | null;
    assets: string | null;
};

export type Brief = {
    id: string;
    title: string;
    clientId: string;
    category: string;
    draft: BriefDraft;
    createdAt: string;
    updatedAt: string;
};

export type CandidateStatus = 'tersedia' | 'terpilih';

export type Candidate = {
    id: string;
    briefId: string;
    freelancerId: string;
    matchPercentage: number;
    matchReason: string;
    status: CandidateStatus;
};

export type CandidateAttachment = {
    candidateId: string;
    fullName: string;
    avatarUrl: string;
    title: string;
    rating: number;
    priceFrom: number;
    bio: string;
};

export type OfferStatus = 'Menunggu' | 'Ditolak' | 'Diterima';

export type Offer = {
    id: string;
    briefId: string;
    clientId: string;
    freelancerId: string;
    title: string;
    description: string;
    category: string;
    amount: number;
    durationDays: number;
    status: OfferStatus;
    sentAt: string;
    respondedAt: string | null;
    roomId: string | null;
};

export type ProjectStatus =
    | 'Berjalan'
    | 'Negosiasi'
    | 'Menunggu DP'
    | 'Menunggu Pelunasan'
    | 'Menunggu Review'
    | 'Revisi'
    | 'Selesai';

export type Project = {
    id: string;
    briefId: string | null;
    clientId: string;
    freelancerId: string;
    title: string;
    category: string;
    status: ProjectStatus;
    deadline: string;
    progress: number | null;
    coverImageUrl: string;
    createdAt: string;
    updatedAt: string;
};

export type Room = {
    id: string;
    projectId: string | null;
    clientId: string;
    freelancerId: string;
    projectTitle: string;
    unreadCount: number;
    createdAt: string;
    lastMessageAt: string;
};

export type MessageSenderType = 'user' | 'ai';

export type Message = {
    id: string;
    roomId: string | null;
    briefId: string | null;
    senderType: MessageSenderType;
    senderId: string | null;
    content: string;
    imageUrl: string | null;
    candidateId?: string | null;
    createdAt: string;
};

export type ContractStatus = 'menunggu' | 'disepakati';

export type Contract = {
    id: string;
    roomId: string;
    projectId: string;
    briefId: string | null;
    title: string;
    category: string;
    clientId: string;
    freelancerId: string;
    status: ContractStatus;
    clientApproved: boolean;
    freelancerApproved: boolean;
    totalAmount: number;
    durationDays: number;
    targetDate: string;
    maxRevisions: number;
    additionalRevisionFee: number;
    otherTerms: string;
    createdAt: string;
};
