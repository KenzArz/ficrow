import { Link } from '@inertiajs/react';
import { MessageSquare } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
    formatCurrency,
    formatDate,
    formatDurationDays,
    formatRelativeTime,
} from '@/lib/format';
import { job as jobRoute } from '@/routes';
import type { AppUser, JobChatMessage, JobPost } from '@/types/models';

type WorkerDraftCardProps = {
    job: JobPost;
    client?: AppUser;
    lastMessage: JobChatMessage;
    currentUserId: string;
};

const detailItemClassName =
    'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-small';

export function WorkerDraftCard({
    job,
    client,
    lastMessage,
    currentUserId,
}: WorkerDraftCardProps) {
    return (
        <article className="flex flex-col gap-4 rounded-card border border-border-default bg-surface-elevated p-5">
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 items-center rounded-pill border border-border-strong bg-surface-raised px-2.5 text-caption text-text-secondary">
                            {job.category}
                        </span>
                        <JobStatusBadge status={job.status} size="sm" />
                    </div>
                    <StatusBadge tone="info" size="sm">
                        Draft
                    </StatusBadge>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Link
                        href={jobRoute.url(job.id)}
                        className="self-start font-heading text-h5 font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                    >
                        {job.title}
                    </Link>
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
                                {client?.fullName ?? 'Klien'}
                            </span>
                        </span>
                    </div>
                </div>

                {job.summary && (
                    <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                        {job.summary}
                    </p>
                )}
            </div>

            {job.skills.length > 0 && <SkillPills skills={job.skills} />}

            <div className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-sm bg-surface-page px-4 py-3 sm:grid-cols-2">
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Budget klien</span>
                    <span className="font-medium text-text-primary">
                        {formatCurrency(job.budget)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Durasi</span>
                    <span className="text-text-primary">
                        {formatDurationDays(job.durationDays)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Batas lamaran</span>
                    <span className="text-text-primary">
                        {formatDate(job.closesAt)}
                    </span>
                </div>
            </div>

            <div className="flex flex-col gap-1 text-small">
                <span className="text-caption text-text-muted">
                    Chat terakhir
                </span>
                <p className="leading-relaxed text-text-secondary">
                    {lastMessage.senderId === currentUserId ? 'Anda: ' : ''}
                    {lastMessage.content}
                </p>
                <span className="text-caption text-text-muted">
                    {formatRelativeTime(lastMessage.createdAt)}
                </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-default pt-3">
                <Link
                    href={jobRoute.url(job.id)}
                    className="inline-flex h-7 items-center justify-center gap-2 rounded-pill bg-base-turquoise px-3 text-small font-medium text-text-on-primary transition-colors hover:bg-turquoise-400 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                >
                    <MessageSquare
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    Lanjut Chat
                </Link>
            </div>
        </article>
    );
}
