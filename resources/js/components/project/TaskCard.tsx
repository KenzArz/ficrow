import { AlignLeft, Check, Clock, Lock } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { formatDate, formatDayMonth } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AppUser, KanbanTask, TaskPriority } from '@/types/models';

const priorityStyles: Record<
    TaskPriority,
    { text: string; activeBars: number }
> = {
    Rendah: { text: 'text-base-turquoise', activeBars: 1 },
    Sedang: { text: 'text-semantic-warning-base', activeBars: 2 },
    Tinggi: { text: 'text-accent-coral', activeBars: 3 },
};

const barHeights = ['h-1.5', 'h-2.5', 'h-3.5'];

type TaskCardProps = {
    task: KanbanTask;
    assignee: AppUser | null;
    canEdit: boolean;
};

export function TaskCard({ task, assignee, canEdit }: TaskCardProps) {
    const priority = priorityStyles[task.priority];

    return (
        <article className="rounded-card border border-border-default bg-surface-raised p-3">
            <div className="flex items-center gap-1.5 text-caption font-medium text-text-secondary">
                {!canEdit && (
                    <Lock
                        aria-hidden="true"
                        className="size-3.5 shrink-0"
                        strokeWidth={1.75}
                    />
                )}
                {task.code}
            </div>

            <h3 className="mt-2 line-clamp-2 text-small leading-snug font-semibold text-text-primary">
                {task.title}
            </h3>

            <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-caption text-text-secondary">
                    {task.description && (
                        <AlignLeft
                            aria-label="Memiliki deskripsi"
                            className="size-3.5 shrink-0"
                            strokeWidth={1.75}
                        />
                    )}

                    <span
                        className={cn(
                            'inline-flex h-5 shrink-0 items-center gap-1.5 rounded-sm bg-surface-page px-2 font-medium',
                            priority.text,
                        )}
                    >
                        <span
                            aria-hidden="true"
                            className="inline-flex items-end gap-[2px]"
                        >
                            {barHeights.map((height, index) => (
                                <span
                                    key={height}
                                    className={cn(
                                        'w-1 rounded-pill bg-current',
                                        height,
                                        index >= priority.activeBars &&
                                            'opacity-25',
                                    )}
                                />
                            ))}
                        </span>
                        {task.priority}
                    </span>

                    {task.dueDate && (
                        <span
                            title={`Tenggat ${formatDate(task.dueDate)}`}
                            className="inline-flex h-5 shrink-0 items-center gap-1 rounded-sm bg-surface-page px-2"
                        >
                            <Clock
                                aria-hidden="true"
                                className="size-3.5"
                                strokeWidth={1.75}
                            />
                            {formatDayMonth(task.dueDate)}
                        </span>
                    )}

                    {task.revisionNumber !== null && (
                        <span
                            className={cn(
                                'inline-flex h-5 shrink-0 items-center gap-1 rounded-sm bg-surface-page px-2 font-medium',
                                task.revisionResolved
                                    ? 'text-semantic-success-shade'
                                    : 'text-semantic-warning-shade',
                            )}
                        >
                            Revisi #{task.revisionNumber}
                            {task.revisionResolved && (
                                <Check
                                    aria-hidden="true"
                                    className="size-3"
                                    strokeWidth={2}
                                />
                            )}
                        </span>
                    )}
                </div>

                {assignee && (
                    <Avatar
                        src={assignee.avatarUrl}
                        alt=""
                        name={assignee.fullName}
                        size="xs"
                        className="shrink-0"
                    />
                )}
            </div>
        </article>
    );
}
