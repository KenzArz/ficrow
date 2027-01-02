import { router } from '@inertiajs/react';
import {
    ArrowLeft,
    Briefcase,
    CalendarDays,
    ChevronRight,
    CircleDollarSign,
    Clock,
    PanelRightClose,
} from 'lucide-react';
import { FreelancerApplyCard } from '@/components/assistant/FreelancerApplyCard';
import { FreelancerJobChat } from '@/components/assistant/FreelancerJobChat';
import { SkillPills } from '@/components/assistant/SkillPills';
import { JobDescriptionText } from '@/components/jobs/JobDescriptionText';
import {
    ApplicationStatusBadge,
    JobStatusBadge,
} from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatDurationDays,
} from '@/lib/format';
import { room as roomRoute } from '@/routes';
import type {
    AppUser,
    JobApplication,
    JobChatMessage,
    JobPost,
} from '@/types/models';

type FreelancerJobPanelProps = {
    jobs: JobPost[];
    usersById: Map<string, AppUser>;
    applicationsByJobId: Map<string, JobApplication>;
    jobChatMessages: JobChatMessage[];
    currentUserId: string;
    selectedJobId: string | null;
    onSelectJob: (jobId: string) => void;
    onBack: () => void;
    onApply: (jobId: string, proposedAmount: number) => Promise<string | null>;
    onSendJobChatMessage: (
        jobId: string,
        content: string,
    ) => Promise<string | null>;
    onCreateRoom: (jobId: string) => Promise<string | null>;
    onCollapse: () => void;
};

const detailItemClassName =
    'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-small';

export function FreelancerJobPanel({
    jobs,
    usersById,
    applicationsByJobId,
    jobChatMessages,
    currentUserId,
    selectedJobId,
    onSelectJob,
    onBack,
    onApply,
    onSendJobChatMessage,
    onCreateRoom,
    onCollapse,
}: FreelancerJobPanelProps) {
    const selectedJob = selectedJobId
        ? (jobs.find((job) => job.id === selectedJobId) ?? null)
        : null;

    if (selectedJob) {
        const client = usersById.get(selectedJob.clientId);
        const application = applicationsByJobId.get(selectedJob.id);
        const selectedJobMessages = jobChatMessages.filter(
            (message) =>
                message.jobId === selectedJob.id &&
                message.freelancerId === currentUserId,
        );

        return (
            <div className="flex h-full min-h-0 flex-col">
                <header className="flex h-workspace-header shrink-0 items-center justify-between gap-4 border-b border-border-default pr-4 pl-6">
                    <Button variant="outlineNeutral" size="sm" onClick={onBack}>
                        <ArrowLeft
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Kembali ke Daftar
                    </Button>
                    <IconButton
                        aria-label="Lipat panel"
                        size="sm"
                        onClick={onCollapse}
                    >
                        <PanelRightClose
                            aria-hidden="true"
                            className="size-5"
                            strokeWidth={1.75}
                        />
                    </IconButton>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 xl:overflow-hidden">
                    <div className="flex min-h-0 flex-col gap-3 xl:h-full">
                        <h2 className="shrink-0 font-heading text-h5 font-semibold text-text-primary">
                            Detail Lowongan
                        </h2>
                        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                            <div className="flex min-h-0 flex-col gap-3 xl:overflow-y-auto xl:pr-1">
                                <section className="flex flex-col gap-3 rounded-card border border-border-default bg-surface-elevated p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="inline-flex h-6 items-center rounded-pill border border-border-strong bg-surface-raised px-2.5 text-caption text-text-secondary">
                                            {selectedJob.category}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {application && (
                                                <ApplicationStatusBadge
                                                    status={application.status}
                                                    size="sm"
                                                />
                                            )}
                                            <JobStatusBadge
                                                status={selectedJob.status}
                                                size="sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <h3 className="font-heading text-h5 font-semibold text-text-primary">
                                            {selectedJob.title}
                                        </h3>
                                        <div className="flex items-center gap-2 text-small text-text-secondary">
                                            {client && (
                                                <Avatar
                                                    src={client.avatarUrl}
                                                    alt=""
                                                    name={client.fullName}
                                                    size="xs"
                                                />
                                            )}
                                            <span>
                                                Diposting oleh{' '}
                                                <span className="font-medium text-text-primary">
                                                    {client?.fullName ??
                                                        'Klien'}
                                                </span>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <span className="text-small font-medium text-text-primary">
                                            Deskripsi Singkat
                                        </span>
                                        <p className="text-small leading-relaxed text-text-secondary">
                                            {selectedJob.summary}
                                        </p>
                                    </div>

                                    {selectedJob.skills.length > 0 && (
                                        <SkillPills
                                            skills={selectedJob.skills}
                                            wrap
                                        />
                                    )}

                                    <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-sm bg-surface-page px-3 py-2.5 sm:grid-cols-2">
                                        <div className={detailItemClassName}>
                                            <span className="text-text-secondary">
                                                Budget Klien
                                            </span>
                                            <span className="font-medium text-text-primary">
                                                {formatCurrency(
                                                    selectedJob.budget,
                                                )}
                                            </span>
                                        </div>
                                        <div className={detailItemClassName}>
                                            <span className="text-text-secondary">
                                                Batas Lamaran
                                            </span>
                                            <span className="text-text-primary">
                                                {formatDate(
                                                    selectedJob.closesAt,
                                                )}
                                            </span>
                                        </div>
                                        <div className={detailItemClassName}>
                                            <span className="text-text-secondary">
                                                Durasi
                                            </span>
                                            <span className="text-text-primary">
                                                {formatDurationDays(
                                                    selectedJob.durationDays,
                                                )}
                                            </span>
                                        </div>
                                        {application && (
                                            <>
                                                <div
                                                    className={
                                                        detailItemClassName
                                                    }
                                                >
                                                    <span className="text-text-secondary">
                                                        Penawaran Anda
                                                    </span>
                                                    <span className="font-medium text-text-primary">
                                                        {formatCurrency(
                                                            application.proposedAmount,
                                                        )}
                                                    </span>
                                                </div>
                                                <div
                                                    className={
                                                        detailItemClassName
                                                    }
                                                >
                                                    <span className="text-text-secondary">
                                                        Tanggal Dikirim
                                                    </span>
                                                    <span className="text-text-primary">
                                                        {formatDateTime(
                                                            application.createdAt,
                                                        )}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {application?.status === 'Diterima' &&
                                        application.roomId && (
                                            <div className="flex justify-end">
                                                <Button
                                                    variant="primary"
                                                    size="md"
                                                    onClick={() => {
                                                        if (
                                                            application.roomId
                                                        ) {
                                                            router.visit(
                                                                roomRoute.url(
                                                                    application.roomId,
                                                                ),
                                                            );
                                                        }
                                                    }}
                                                >
                                                    Buka Room
                                                </Button>
                                            </div>
                                        )}
                                </section>

                                {!application &&
                                    selectedJob.status === 'Terbuka' && (
                                        <FreelancerApplyCard
                                            key={`apply-${selectedJob.id}`}
                                            job={selectedJob}
                                            onApply={(proposedAmount) =>
                                                onApply(
                                                    selectedJob.id,
                                                    proposedAmount,
                                                )
                                            }
                                        />
                                    )}
                                {selectedJob.description && (
                                    <section className="flex flex-col gap-3 rounded-card border border-border-default bg-surface-elevated p-4">
                                        <h3 className="font-heading text-body font-semibold text-text-primary">
                                            Deskripsi Lengkap
                                        </h3>
                                        <JobDescriptionText
                                            text={selectedJob.description}
                                        />
                                    </section>
                                )}
                            </div>

                            <div className="flex min-h-0 flex-col">
                                <FreelancerJobChat
                                    key={`chat-${selectedJob.id}`}
                                    jobId={selectedJob.id}
                                    client={client}
                                    messages={selectedJobMessages}
                                    currentUserId={currentUserId}
                                    canOpenRoom={
                                        application?.status === 'Diterima' &&
                                        Boolean(application.roomId)
                                    }
                                    onSend={(content) =>
                                        onSendJobChatMessage(
                                            selectedJob.id,
                                            content,
                                        )
                                    }
                                    onCreateRoom={() =>
                                        onCreateRoom(selectedJob.id)
                                    }
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full min-h-0 flex-col">
            <header className="flex h-workspace-header shrink-0 items-center justify-between gap-4 border-b border-border-default pr-4 pl-6">
                <div className="flex min-w-0 items-center gap-2">
                    <h2 className="text-h5 font-medium text-text-primary">
                        Lowongan
                    </h2>
                    <span className="text-small text-text-secondary">
                        ({jobs.length})
                    </span>
                </div>
                <IconButton
                    aria-label="Lipat panel"
                    size="sm"
                    onClick={onCollapse}
                >
                    <PanelRightClose
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.75}
                    />
                </IconButton>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
                <div className="flex w-full flex-col gap-4">
                    {jobs.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                            <Briefcase
                                aria-hidden="true"
                                className="size-10 text-text-muted"
                                strokeWidth={1.5}
                            />
                            <h3 className="mt-3 font-heading text-h5 font-semibold text-text-primary">
                                Belum ada lowongan yang cocok
                            </h3>
                            <p className="mt-2 max-w-xs text-small text-text-secondary">
                                Coba ceritakan jenis proyek atau keahlian lain
                                di chat.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {jobs.map((job) => {
                                const client = usersById.get(job.clientId);
                                const application = applicationsByJobId.get(
                                    job.id,
                                );

                                return (
                                    <article
                                        key={job.id}
                                        className="flex flex-col gap-3 rounded-card bg-surface-elevated p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-small text-text-secondary">
                                                {job.category}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {application && (
                                                    <ApplicationStatusBadge
                                                        status={
                                                            application.status
                                                        }
                                                        size="sm"
                                                    />
                                                )}
                                                <JobStatusBadge
                                                    status={job.status}
                                                    size="sm"
                                                />
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onSelectJob(job.id)
                                                }
                                                className="self-start text-left font-heading text-body font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                            >
                                                {job.title}
                                            </button>
                                            <div className="flex items-center gap-2 text-caption text-text-secondary">
                                                {client && (
                                                    <Avatar
                                                        src={client.avatarUrl}
                                                        alt=""
                                                        name={client.fullName}
                                                        size="xs"
                                                    />
                                                )}
                                                <span className="truncate">
                                                    {client?.fullName ??
                                                        'Klien'}
                                                </span>
                                            </div>
                                        </div>

                                        {job.summary && (
                                            <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                                                {job.summary}
                                            </p>
                                        )}

                                        {job.skills.length > 0 && (
                                            <SkillPills
                                                skills={job.skills}
                                                wrap
                                            />
                                        )}

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-secondary">
                                            <span className="inline-flex items-center gap-1">
                                                <CircleDollarSign
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                    strokeWidth={1.75}
                                                />
                                                {formatCurrency(job.budget)}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                    strokeWidth={1.75}
                                                />
                                                {formatDurationDays(
                                                    job.durationDays,
                                                )}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <CalendarDays
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                    strokeWidth={1.75}
                                                />
                                                Batas {formatDate(job.closesAt)}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-end">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onSelectJob(job.id)
                                                }
                                                className="inline-flex h-7 items-center justify-center gap-2 rounded-pill bg-surface-inverse px-3 text-small font-medium text-text-on-inverse transition-colors hover:bg-neutral-200 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                            >
                                                Lihat Detail
                                                <ChevronRight
                                                    aria-hidden="true"
                                                    className="size-4"
                                                    strokeWidth={1.75}
                                                />
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
