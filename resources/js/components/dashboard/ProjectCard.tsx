import { Link } from '@inertiajs/react';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { StatusTone } from '@/components/ui/StatusBadge';
import { calculateDaysRemaining, formatDaysRemaining } from '@/lib/format';
import { cn } from '@/lib/utils';
import { project as projectRoute } from '@/routes';
import type { AppUser, Project, ProjectStatus } from '@/types/models';

const statusTones: Record<ProjectStatus, StatusTone> = {
    Berjalan: 'turquoise',
    Negosiasi: 'neutral',
    'Menunggu DP': 'info',
    'Menunggu Pelunasan': 'info',
    'Menunggu Review': 'warning',
    Revisi: 'error',
    Selesai: 'success',
};

type ProjectCardProps = {
    project: Project;
    freelancer: AppUser;
};

export function ProjectCard({ project, freelancer }: ProjectCardProps) {
    const showDayBadge =
        project.status !== 'Negosiasi' && project.status !== 'Menunggu DP';
    const daysRemaining = calculateDaysRemaining(project.deadline);
    const urgent = daysRemaining <= 4;
    const progressTotal = project.taskTotal ?? 0;
    const showProgress =
        project.progress !== null &&
        progressTotal > 0 &&
        project.status !== 'Negosiasi' &&
        project.status !== 'Menunggu DP';
    const progress = project.progress ?? 0;
    const circumference = 2 * Math.PI * 6;
    const dashOffset =
        circumference * (1 - Math.min(progress / progressTotal, 1));

    return (
        <Link
            href={projectRoute.url(project.id)}
            className="group block h-full rounded-card focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
        >
            <article className="flex h-full flex-col overflow-hidden rounded-card bg-surface-elevated transition-colors group-hover:bg-surface-raised">
                <div className="relative aspect-[var(--layout-project-cover-ratio)] w-full overflow-hidden bg-surface-raised">
                    <img
                        src={project.coverImageUrl}
                        alt={project.title}
                        className="size-full object-cover"
                    />
                    {showDayBadge && (
                        <span
                            className={cn(
                                'absolute top-3 right-3 inline-flex h-6 items-center rounded-pill border px-2 text-caption font-medium',
                                urgent
                                    ? 'border-semantic-error-base bg-semantic-error-tint/90 text-semantic-error-shade'
                                    : 'border-base-white/50 bg-base-charcoal/60 text-text-primary',
                            )}
                        >
                            {formatDaysRemaining(project.deadline)}
                        </span>
                    )}
                </div>

                <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-center gap-2">
                        <Avatar
                            src={freelancer.avatarUrl}
                            alt=""
                            name={freelancer.fullName}
                            size="xs"
                        />
                        <span className="truncate text-body font-medium text-text-primary">
                            {freelancer.fullName}
                        </span>
                    </div>

                    <h3 className="line-clamp-2 min-h-14 text-h5 font-medium text-text-primary">
                        {project.title}
                    </h3>

                    <div className="mt-auto flex items-center justify-between gap-2">
                        <StatusBadge tone={statusTones[project.status]}>
                            {project.status}
                        </StatusBadge>

                        {showProgress && (
                            <span className="inline-flex items-center gap-1.5 text-small font-medium text-text-primary">
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 16 16"
                                    className="size-4 -rotate-90"
                                >
                                    <circle
                                        cx="8"
                                        cy="8"
                                        r="6"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        className="text-surface-overlay"
                                    />
                                    <circle
                                        cx="8"
                                        cy="8"
                                        r="6"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeDasharray={circumference}
                                        strokeDashoffset={dashOffset}
                                        className="text-base-turquoise"
                                    />
                                </svg>
                                {progress}/{progressTotal}
                            </span>
                        )}
                    </div>
                </div>
            </article>
        </Link>
    );
}
