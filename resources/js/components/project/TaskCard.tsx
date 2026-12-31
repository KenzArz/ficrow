import { AlignLeft, Check, Clock, Lock } from 'lucide-react';
import type { DragEvent } from 'react';
import { TaskPriority } from '@/components/project/TaskPriority';
import { Avatar } from '@/components/ui/Avatar';
import { formatDate, formatDayMonth } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AppUser, KanbanTask } from '@/types/models';

type TaskCardProps = {
    task: KanbanTask;
    assignee: AppUser | null;
    canEdit: boolean;
    isSelected?: boolean;
    onSelect?: () => void;
    draggable?: boolean;
    onDragStart?: (event: DragEvent<HTMLElement>) => void;
    onDragEnd?: () => void;
};

export function TaskCard({
    task,
    assignee,
    canEdit,
    isSelected = false,
    onSelect,
    draggable = false,
    onDragStart,
    onDragEnd,
}: TaskCardProps) {
    return (
        <article
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            onClick={onSelect}
            onKeyDown={(event) => {
                if (!onSelect) {
                    return;
                }

                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect();
                }
            }}
            draggable={draggable}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            className={cn(
                'rounded-card border border-border-default bg-surface-raised p-3 transition-colors',
                onSelect &&
                    'cursor-pointer hover:border-border-strong focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                isSelected && 'border-base-turquoise',
                draggable && 'cursor-grab active:cursor-grabbing',
            )}
        >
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

                    <span className="inline-flex h-5 shrink-0 items-center rounded-sm bg-surface-page px-2">
                        <TaskPriority priority={task.priority} />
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
