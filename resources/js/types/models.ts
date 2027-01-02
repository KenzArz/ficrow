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
    taskTotal: number | null;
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

export type RoomPrdSection = {
    title: string;
    content: string | string[];
};

export type RoomPrd = {
    id: string;
    roomId: string;
    briefId: string | null;
    title: string;
    category: string;
    sections: RoomPrdSection[];
    updatedAt: string;
    updatedBy: 'ai';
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
    chatId?: string | null;
    jobIds?: string[];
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

export type TaskStatus = 'Backlog' | 'Todo' | 'In Progress' | 'Done';

export type TaskPriority = 'Rendah' | 'Sedang' | 'Tinggi';

export type TaskChecklistItem = {
    id: string;
    text: string;
    done: boolean;
};

export type TaskAttachmentKind = 'image' | 'pdf' | 'archive';

export type TaskAttachment = {
    id: string;
    name: string;
    kind: TaskAttachmentKind;
    size: number;
    url: string | null;
};

export type TaskLink = {
    id: string;
    title: string;
    url: string;
};

export type TaskActivity = {
    id: string;
    actorId: string;
    action: string;
    createdAt: string;
};

export type KanbanTask = {
    id: string;
    projectId: string;
    code: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    labels: string[];
    checklist: TaskChecklistItem[];
    attachments: TaskAttachment[];
    links?: TaskLink[];
    assigneeId: string;
    revisionNumber: number | null;
    revisionResolved: boolean;
    activities: TaskActivity[];
    createdAt: string;
    updatedAt: string;
};

export type PreviewStatus = 'Menunggu Review' | 'Disetujui';

export type PreviewDeliverable = {
    id: string;
    projectId: string;
    kind: 'preview';
    version: string;
    title: string;
    fileName: string;
    fileUrl: string | null;
    status: PreviewStatus;
    createdAt: string;
};

export type FinalDeliverable = {
    id: string;
    projectId: string;
    kind: 'final';
    title: string;
    fileName: string;
    fileUrl: string | null;
    createdAt: string;
};

export type Deliverable = PreviewDeliverable | FinalDeliverable;

export type ProjectPayment = {
    id: string;
    projectId: string;
    totalAmount: number;
    paidAmount: number;
    updatedAt: string;
};

export type JobStatus = 'Terbuka' | 'Ditutup' | 'Terisi';

export type JobPost = {
    id: string;
    briefId: string;
    clientId: string;
    title: string;
    category: string;
    summary: string;
    description?: string;
    skills: string[];
    budget: number;
    durationDays: number;
    closesAt: string;
    status: JobStatus;
    createdAt: string;
};

export type ApplicationStatus =
    | 'Terkirim'
    | 'Diterima'
    | 'Ditolak'
    | 'Dibatalkan';

export type JobApplication = {
    id: string;
    jobId: string;
    freelancerId: string;
    proposedAmount: number;
    message: string;
    status: ApplicationStatus;
    roomId: string | null;
    createdAt: string;
};

export type FreelancerChat = {
    id: string;
    freelancerId: string;
    title: string;
    createdAt: string;
    updatedAt: string;
};

export type JobChatMessage = {
    id: string;
    jobId: string;
    clientId: string;
    freelancerId: string;
    senderId: string;
    content: string;
    createdAt: string;
};
