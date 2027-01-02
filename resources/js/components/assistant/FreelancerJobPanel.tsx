import {
    Briefcase,
    CalendarDays,
    ChevronRight,
    CircleDollarSign,
    Clock,
    MessageSquare,
    PanelRightClose,
} from 'lucide-react';
import { useState } from 'react';
import { FreelancerJobDetailDialog } from '@/components/assistant/FreelancerJobDetailDialog';
import { SkillPills } from '@/components/assistant/SkillPills';
import {
    ApplicationStatusBadge,
    JobStatusBadge,
} from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatCurrency, formatDate, formatDurationDays } from '@/lib/format';
import { orderFreelancerAssistantJobs } from '@/lib/job';
import { cn } from '@/lib/utils';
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
    currentUser: AppUser;
    onApply: (jobId: string, proposedAmount: number) => Promise<string | null>;
    onSendJobChatMessage: (
        jobId: string,
        content: string,
    ) => Promise<string | null>;
    onCreateRoom: (jobId: string) => Promise<string | null>;
    onCollapse: () => void;
};

export function FreelancerJobPanel({
    jobs,
    usersById,
    applicationsByJobId,
    jobChatMessages,
    currentUser,
    onApply,
    onSendJobChatMessage,
    onCreateRoom,
    onCollapse,
}: FreelancerJobPanelProps) {
    const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
    const [viewedJobIds, setViewedJobIds] = useState<string[]>([]);
    const [openingRoomJobId, setOpeningRoomJobId] = useState<string | null>(
        null,
    );
    const [roomError, setRoomError] = useState<string | null>(null);
    const selectedJob = selectedJobId
        ? (jobs.find((job) => job.id === selectedJobId) ?? null)
        : null;
    const orderedJobs = orderFreelancerAssistantJobs(
        jobs,
        applicationsByJobId,
        viewedJobIds,
    );

    function openJobDetail(jobId: string): void {
        setViewedJobIds((current) => [
            jobId,
            ...current.filter((item) => item !== jobId),
        ]);
        setSelectedJobId(jobId);
    }

    async function handleOpenRoom(jobId: string): Promise<void> {
        if (openingRoomJobId) {
            return;
        }

        setOpeningRoomJobId(jobId);
        setRoomError(null);

        try {
            const error = await onCreateRoom(jobId);

            if (error) {
                setRoomError(error);
            }
        } finally {
            setOpeningRoomJobId(null);
        }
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

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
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
                            Coba ceritakan jenis proyek atau keahlian lain di
                            chat.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {roomError && (
                            <p
                                role="alert"
                                className="rounded-card border border-semantic-error-base/40 bg-semantic-error-tint px-4 py-3 text-small text-semantic-error-shade"
                            >
                                {roomError}
                            </p>
                        )}
                        {orderedJobs.map((job) => {
                            const client = usersById.get(job.clientId);
                            const application = applicationsByJobId.get(job.id);
                            const isAccepted =
                                application?.status === 'Diterima';
                            const isApplying =
                                application?.status === 'Terkirim';

                            return (
                                <article
                                    key={job.id}
                                    className={cn(
                                        'flex flex-col gap-3 rounded-card border p-4 transition-colors',
                                        isAccepted
                                            ? 'border-semantic-success-base/70 bg-semantic-success-tint/40 shadow-[0_12px_32px_-20px_var(--color-semantic-success-base)] ring-1 ring-semantic-success-base/20'
                                            : isApplying
                                              ? 'border-base-turquoise/70 bg-turquoise-900/25 shadow-[0_12px_32px_-20px_var(--color-base-turquoise)] ring-1 ring-base-turquoise/20'
                                              : 'border-transparent bg-surface-elevated',
                                    )}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-small text-text-secondary">
                                            {job.category}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {application && (
                                                <ApplicationStatusBadge
                                                    status={application.status}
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
                                                openJobDetail(job.id)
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
                                                {client?.fullName ?? 'Klien'}
                                            </span>
                                        </div>
                                    </div>

                                    {job.summary && (
                                        <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                                            {job.summary}
                                        </p>
                                    )}

                                    {job.skills.length > 0 && (
                                        <SkillPills skills={job.skills} wrap />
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

                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        {isAccepted && (
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                disabled={
                                                    openingRoomJobId !== null
                                                }
                                                onClick={() =>
                                                    void handleOpenRoom(job.id)
                                                }
                                            >
                                                <MessageSquare
                                                    aria-hidden="true"
                                                    className="size-4"
                                                    strokeWidth={1.75}
                                                />
                                                {openingRoomJobId === job.id
                                                    ? 'Membuka...'
                                                    : 'Buka Room'}
                                            </Button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openJobDetail(job.id)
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

            {selectedJob && (
                <FreelancerJobDetailDialog
                    key={selectedJob.id}
                    job={selectedJob}
                    client={usersById.get(selectedJob.clientId)}
                    application={applicationsByJobId.get(selectedJob.id)}
                    messages={jobChatMessages.filter(
                        (message) =>
                            message.jobId === selectedJob.id &&
                            message.freelancerId === currentUser.id,
                    )}
                    currentUser={currentUser}
                    usersById={usersById}
                    onApply={onApply}
                    onSend={onSendJobChatMessage}
                    onCreateRoom={onCreateRoom}
                    onClose={() => setSelectedJobId(null)}
                />
            )}
        </div>
    );
}
