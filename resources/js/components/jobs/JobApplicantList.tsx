import { router } from '@inertiajs/react';
import { MessageSquare, Star } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { ApplicationStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { room as roomRoute } from '@/routes';
import type { AppUser, Freelancer, JobApplication } from '@/types/models';

type JobApplicantListProps = {
    applications: JobApplication[];
    usersById: Map<string, AppUser>;
    freelancersById: Map<string, Freelancer>;
    canManage: boolean;
    processingId: string | null;
    onAccept: (application: JobApplication) => void;
    onReject: (application: JobApplication) => void;
    onChat?: (application: JobApplication) => void;
};

export function JobApplicantList({
    applications,
    usersById,
    freelancersById,
    canManage,
    processingId,
    onAccept,
    onReject,
    onChat,
}: JobApplicantListProps) {
    if (applications.length === 0) {
        return (
            <p className="rounded-card bg-surface-elevated px-6 py-10 text-center text-small text-text-secondary">
                Belum ada lamaran
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {applications.map((application) => {
                const user = usersById.get(application.freelancerId);
                const freelancer = freelancersById.get(
                    application.freelancerId,
                );

                if (!user || !freelancer) {
                    return null;
                }

                const canAct = canManage && application.status === 'Terkirim';
                const busy = processingId !== null;

                return (
                    <article
                        key={application.id}
                        className="flex flex-col gap-4 rounded-card border border-border-default bg-surface-elevated p-5"
                    >
                        <div className="flex items-start gap-3">
                            <Avatar
                                src={user.avatarUrl}
                                alt=""
                                name={user.fullName}
                                size="lg"
                            />
                            <div className="min-w-0 flex-1">
                                <h3 className="truncate text-body font-medium text-text-primary">
                                    {user.fullName}
                                </h3>
                                <p className="text-small text-text-secondary">
                                    {freelancer.title}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-secondary">
                                    <span className="inline-flex items-center gap-1">
                                        <Star
                                            aria-hidden="true"
                                            className="size-3.5 fill-accent-amber text-accent-amber"
                                        />
                                        {freelancer.rating.toFixed(1)} (
                                        {freelancer.reviewCount} Ulasan)
                                    </span>
                                    <span>
                                        {freelancer.projectCount} Proyek
                                    </span>
                                </div>
                            </div>
                            <ApplicationStatusBadge
                                status={application.status}
                                size="sm"
                            />
                        </div>

                        <SkillPills skills={freelancer.skills} />

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-3">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-secondary">
                                <span>
                                    Harga diajukan{' '}
                                    <span className="font-medium text-text-primary">
                                        {formatCurrency(
                                            application.proposedAmount,
                                        )}
                                    </span>
                                </span>
                                <span>
                                    Dikirim{' '}
                                    {formatRelativeTime(application.createdAt)}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                {onChat && (
                                    <Button
                                        variant="outlineNeutral"
                                        size="sm"
                                        onClick={() => onChat(application)}
                                    >
                                        <MessageSquare
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                        Chat
                                    </Button>
                                )}
                                {application.status === 'Diterima' &&
                                    application.roomId && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={() => {
                                                if (application.roomId) {
                                                    router.visit(
                                                        roomRoute.url(
                                                            application.roomId,
                                                        ),
                                                    );
                                                }
                                            }}
                                        >
                                            <MessageSquare
                                                aria-hidden="true"
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                            Buka Room
                                        </Button>
                                    )}
                                {canAct && (
                                    <>
                                        <Button
                                            variant="outlineNeutral"
                                            size="sm"
                                            disabled={busy}
                                            onClick={() =>
                                                onReject(application)
                                            }
                                        >
                                            Tolak
                                        </Button>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            disabled={busy}
                                            onClick={() =>
                                                onAccept(application)
                                            }
                                        >
                                            Terima
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
