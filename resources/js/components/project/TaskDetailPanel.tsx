import {
    Check,
    ChevronDown,
    Clock,
    Download,
    FileArchive,
    FileText,
    Image as ImageIcon,
    MessageCircle,
    PanelRightClose,
    Tag,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import {
    formatFileSize,
    formatRelativeTime,
    formatShortDate,
} from '@/lib/format';
import {
    taskLabelPresets,
    taskPriorityOrder,
    validateTaskDueDate,
    validateTaskTitle,
} from '@/lib/kanban';
import { cn } from '@/lib/utils';
import { TaskPriority } from '@/components/project/TaskPriority';
import { TaskStatusIcon } from '@/components/project/TaskStatusIcon';
import type {
    AppUser,
    KanbanTask,
    Project,
    TaskAttachment,
} from '@/types/models';

export type TaskPatch = Partial<
    Pick<
        KanbanTask,
        | 'title'
        | 'description'
        | 'status'
        | 'priority'
        | 'dueDate'
        | 'labels'
        | 'checklist'
    >
>;

type TaskDetailPanelProps = {
    task: KanbanTask;
    project: Project;
    usersById: Map<string, AppUser>;
    canEdit: boolean;
    hasRoom: boolean;
    onClose: () => void;
    onAskInChat: () => void;
    onUpdateTask: (taskId: string, patch: TaskPatch) => Promise<void>;
};

function AttachmentIcon({ attachment }: { attachment: TaskAttachment }) {
    if (attachment.kind === 'pdf') {
        return (
            <FileText
                aria-hidden="true"
                className="size-7 shrink-0 text-text-secondary"
                strokeWidth={1.5}
            />
        );
    }

    if (attachment.kind === 'image') {
        return (
            <ImageIcon
                aria-hidden="true"
                className="size-5 shrink-0 text-text-secondary"
                strokeWidth={1.75}
            />
        );
    }

    return (
        <FileArchive
            aria-hidden="true"
            className="size-7 shrink-0 text-text-secondary"
            strokeWidth={1.5}
        />
    );
}

export function TaskDetailPanel({
    task,
    project,
    usersById,
    canEdit,
    hasRoom,
    onClose,
    onAskInChat,
    onUpdateTask,
}: TaskDetailPanelProps) {
    const [title, setTitle] = useState(task.title);
    const [description, setDescription] = useState(task.description);
    const [titleError, setTitleError] = useState<string | null>(null);
    const [dueDateError, setDueDateError] = useState<string | null>(null);
    const [labelsOpen, setLabelsOpen] = useState(false);
    const labelPickerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setTitle(task.title);
        setDescription(task.description);
        setTitleError(null);
        setDueDateError(null);
        setLabelsOpen(false);
    }, [task.id, task.title, task.description]);

    useEffect(() => {
        if (!labelsOpen) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            if (
                event.target instanceof Node &&
                !labelPickerRef.current?.contains(event.target)
            ) {
                setLabelsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setLabelsOpen(false);
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [labelsOpen]);

    async function saveTitle(): Promise<void> {
        const error = validateTaskTitle(title);
        setTitleError(error);

        if (error) {
            return;
        }

        const trimmed = title.trim();
        setTitle(trimmed);

        if (trimmed !== task.title) {
            await onUpdateTask(task.id, { title: trimmed });
        }
    }

    async function saveDescription(): Promise<void> {
        const trimmed = description.trim();

        if (trimmed !== task.description) {
            await onUpdateTask(task.id, { description: trimmed });
        }
    }

    async function handleDueDateChange(value: string): Promise<void> {
        const nextDueDate = value || null;
        const error = validateTaskDueDate(nextDueDate, project.deadline);
        setDueDateError(error);

        if (error) {
            return;
        }

        await onUpdateTask(task.id, { dueDate: nextDueDate });
    }

    async function toggleLabel(label: string): Promise<void> {
        const labels = task.labels.includes(label)
            ? task.labels.filter((item) => item !== label)
            : [...task.labels, label];

        await onUpdateTask(task.id, { labels });
    }

    async function toggleChecklistItem(
        itemId: string,
        done: boolean,
    ): Promise<void> {
        const checklist = task.checklist.map((item) =>
            item.id === itemId ? { ...item, done } : item,
        );

        await onUpdateTask(task.id, { checklist });
    }

    const activities = [...task.activities].sort((first, second) =>
        second.createdAt.localeCompare(first.createdAt),
    );
    const descriptionRows = Math.max(
        2,
        Math.ceil(Math.max(description.length, 40) / 52),
    );

    return (
        <div className="flex h-full min-h-0 flex-col bg-surface-elevated text-text-primary">
            <header className="flex h-workspace-header shrink-0 items-center justify-between gap-3 border-b border-border-default px-5">
                <div className="flex min-w-0 items-center gap-4">
                    <span className="font-heading text-h5 font-medium text-text-primary">
                        {task.code}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-2 text-small font-semibold text-text-primary">
                        <TaskStatusIcon status={task.status} />
                        <span className="truncate">{task.status}</span>
                    </span>
                </div>
                <IconButton
                    aria-label="Lipat panel detail tugas"
                    size="sm"
                    onClick={onClose}
                >
                    <PanelRightClose
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.75}
                    />
                </IconButton>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-pill [&::-webkit-scrollbar-thumb]:bg-neutral-600 [&::-webkit-scrollbar-track]:bg-transparent">
                {canEdit ? (
                    <div className="flex flex-col gap-1">
                        <textarea
                            value={title}
                            rows={Math.max(1, Math.ceil(title.length / 40))}
                            aria-label="Judul tugas"
                            onChange={(event) => {
                                setTitle(
                                    event.target.value.replaceAll('\n', ' '),
                                );
                                if (titleError) {
                                    setTitleError(null);
                                }
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    event.currentTarget.blur();
                                }
                            }}
                            onBlur={() => void saveTitle()}
                            className="w-full resize-none rounded-sm bg-transparent font-heading text-h4 font-semibold text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                        />
                        {titleError && (
                            <p className="text-caption text-semantic-error-shade">
                                {titleError}
                            </p>
                        )}
                    </div>
                ) : (
                    <h2 className="font-heading text-h4 font-semibold text-text-primary">
                        {task.title}
                    </h2>
                )}

                <div className="mt-4 flex flex-col gap-2.5">
                    <div className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-2">
                        <span className="text-small text-text-muted">
                            Prioritas
                        </span>
                        {canEdit ? (
                            <DropdownMenu
                                label="Pilih prioritas"
                                align="start"
                                triggerClassName="gap-1.5 rounded-sm text-small font-medium text-text-primary hover:opacity-100 hover:text-base-turquoise focus-visible:ring-offset-surface-elevated"
                                trigger={
                                    <>
                                        <TaskPriority
                                            priority={task.priority}
                                            className="text-small"
                                        />
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="size-3.5 text-text-muted"
                                            strokeWidth={1.75}
                                        />
                                    </>
                                }
                                items={taskPriorityOrder.map((option) => ({
                                    label: option,
                                    onSelect: () =>
                                        void onUpdateTask(task.id, {
                                            priority: option,
                                        }),
                                }))}
                            />
                        ) : (
                            <TaskPriority
                                priority={task.priority}
                                className="text-small"
                            />
                        )}
                    </div>

                    <div className="grid grid-cols-[76px_minmax(0,1fr)] items-start gap-2">
                        <span className="text-small leading-6 text-text-muted">
                            Tenggat
                        </span>
                        <div className="flex min-w-0 flex-col gap-1">
                            {canEdit ? (
                                <label className="relative inline-flex w-fit cursor-pointer items-center gap-2 rounded-sm text-small font-medium text-text-primary focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-elevated">
                                    <Clock
                                        aria-hidden="true"
                                        className="size-4 text-text-secondary"
                                        strokeWidth={1.75}
                                    />
                                    {task.dueDate
                                        ? formatShortDate(task.dueDate)
                                        : 'Atur tenggat'}
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="size-3.5 text-text-muted"
                                        strokeWidth={1.75}
                                    />
                                    <input
                                        type="date"
                                        value={task.dueDate ?? ''}
                                        max={project.deadline}
                                        aria-label="Tenggat tugas"
                                        onChange={(event) =>
                                            void handleDueDateChange(
                                                event.target.value,
                                            )
                                        }
                                        className="absolute inset-0 cursor-pointer opacity-0"
                                    />
                                </label>
                            ) : (
                                <span className="inline-flex items-center gap-2 text-small font-medium text-text-primary">
                                    <Clock
                                        aria-hidden="true"
                                        className="size-4 text-text-secondary"
                                        strokeWidth={1.75}
                                    />
                                    {task.dueDate
                                        ? formatShortDate(task.dueDate)
                                        : 'Belum ada tenggat'}
                                </span>
                            )}
                            {dueDateError && (
                                <p className="text-caption text-semantic-error-shade">
                                    {dueDateError}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-2">
                        <span className="text-small text-text-muted">
                            Label
                        </span>
                        <div
                            ref={labelPickerRef}
                            className="relative flex min-w-0 flex-wrap items-center gap-1.5"
                        >
                            {task.labels.length > 0 ? (
                                task.labels.map((label) => (
                                    <span
                                        key={label}
                                        className="inline-flex h-6 items-center gap-1 rounded-sm bg-surface-page px-2 text-caption text-text-primary"
                                    >
                                        <Tag
                                            aria-hidden="true"
                                            className="size-3.5 shrink-0 text-base-turquoise"
                                            strokeWidth={1.75}
                                        />
                                        {label}
                                    </span>
                                ))
                            ) : (
                                <span className="text-small text-text-muted">
                                    Belum ada label
                                </span>
                            )}
                            {canEdit && (
                                <button
                                    type="button"
                                    aria-label="Pilih label"
                                    aria-haspopup="menu"
                                    aria-expanded={labelsOpen}
                                    onClick={() =>
                                        setLabelsOpen((value) => !value)
                                    }
                                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-text-muted transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                >
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="size-3.5"
                                        strokeWidth={1.75}
                                    />
                                </button>
                            )}
                            {labelsOpen && (
                                <div
                                    role="menu"
                                    aria-label="Pilih label"
                                    className="absolute top-full left-0 z-20 mt-2 max-h-64 w-56 overflow-y-auto rounded-card border border-border-default bg-surface-elevated p-1"
                                >
                                    {taskLabelPresets.map((label) => {
                                        const selected =
                                            task.labels.includes(label);

                                        return (
                                            <button
                                                key={label}
                                                type="button"
                                                role="menuitemcheckbox"
                                                aria-checked={selected}
                                                onClick={() =>
                                                    void toggleLabel(label)
                                                }
                                                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-small text-text-primary transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none"
                                            >
                                                <span className="inline-flex size-4 shrink-0 items-center justify-center">
                                                    {selected && (
                                                        <Check
                                                            aria-hidden="true"
                                                            className="size-3.5 text-base-turquoise"
                                                            strokeWidth={2}
                                                        />
                                                    )}
                                                </span>
                                                {label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="my-5 border-t border-border-default" />

                <section>
                    <h3 className="text-small font-semibold text-text-primary">
                        Deskripsi
                    </h3>
                    {canEdit ? (
                        <textarea
                            value={description}
                            rows={descriptionRows}
                            aria-label="Deskripsi tugas"
                            placeholder="Belum ada deskripsi."
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            onBlur={() => void saveDescription()}
                            className="mt-2 w-full resize-none rounded-sm bg-transparent text-small leading-relaxed text-text-secondary placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                        />
                    ) : (
                        <p className="mt-2 text-small leading-relaxed text-text-secondary">
                            {task.description || (
                                <span className="text-text-muted">
                                    Belum ada deskripsi.
                                </span>
                            )}
                        </p>
                    )}
                </section>

                {task.checklist.length > 0 && (
                    <section className="mt-5">
                        <h3 className="text-small font-semibold text-text-primary">
                            Checklist
                        </h3>
                        <ul className="mt-2.5 flex flex-col gap-2.5">
                            {task.checklist.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-start gap-2.5"
                                >
                                    <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={item.done}
                                        aria-label={item.text}
                                        disabled={!canEdit}
                                        onClick={() =>
                                            void toggleChecklistItem(
                                                item.id,
                                                !item.done,
                                            )
                                        }
                                        className={cn(
                                            'mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                                            item.done
                                                ? 'border-base-turquoise bg-base-turquoise text-base-charcoal'
                                                : 'border-border-strong bg-transparent text-transparent',
                                            canEdit
                                                ? 'cursor-pointer'
                                                : 'cursor-default',
                                        )}
                                    >
                                        {item.done && (
                                            <Check
                                                aria-hidden="true"
                                                className="size-3"
                                                strokeWidth={3}
                                            />
                                        )}
                                    </button>
                                    <span className="text-small leading-snug text-text-primary">
                                        {item.text}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {task.attachments.length > 0 && (
                    <section className="mt-5">
                        <h3 className="text-small font-semibold text-text-primary">
                            Lampiran
                        </h3>
                        <div className="mt-2.5 grid grid-cols-2 gap-3">
                            {task.attachments.map((attachment) => {
                                const downloadButton = (
                                    <IconButton
                                        aria-label={`Unduh ${attachment.name}`}
                                        size="sm"
                                        className="shrink-0 text-text-secondary hover:text-text-primary"
                                    >
                                        <Download
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </IconButton>
                                );

                                if (attachment.kind === 'image') {
                                    return (
                                        <div
                                            key={attachment.id}
                                            className="overflow-hidden rounded-card border border-border-default bg-surface-raised p-2.5"
                                        >
                                            <img
                                                src={
                                                    attachment.url ??
                                                    project.coverImageUrl
                                                }
                                                alt={attachment.name}
                                                className="aspect-[4/3] w-full rounded-sm bg-surface-elevated object-cover"
                                            />
                                            <div className="mt-2.5 flex items-center gap-2">
                                                <AttachmentIcon
                                                    attachment={attachment}
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-small font-medium text-text-primary">
                                                        {attachment.name}
                                                    </p>
                                                    <p className="text-caption text-text-muted">
                                                        {formatFileSize(
                                                            attachment.size,
                                                        )}
                                                    </p>
                                                </div>
                                                {downloadButton}
                                            </div>
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={attachment.id}
                                        className={cn(
                                            'flex items-center gap-3 rounded-card border border-border-default bg-surface-raised p-3',
                                            task.attachments.length === 1 &&
                                                'col-span-2',
                                        )}
                                    >
                                        <AttachmentIcon
                                            attachment={attachment}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-small font-medium text-text-primary">
                                                {attachment.name}
                                            </p>
                                            <p className="text-caption text-text-muted">
                                                {formatFileSize(
                                                    attachment.size,
                                                )}
                                            </p>
                                        </div>
                                        {downloadButton}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {activities.length > 0 && (
                    <>
                        <div className="my-5 border-t border-border-default" />
                        <section>
                            <h3 className="text-small font-semibold text-text-primary">
                                Aktivitas
                            </h3>
                            <ol className="mt-3 flex flex-col">
                                {activities.map((activity, index) => {
                                    const actor = usersById.get(
                                        activity.actorId,
                                    );
                                    const isLatest = index === 0;
                                    const isLast =
                                        index === activities.length - 1;

                                    return (
                                        <li
                                            key={activity.id}
                                            className="relative flex items-start gap-3 pb-4 last:pb-0"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    'relative z-10 mt-1.5 size-2.5 shrink-0 rounded-pill',
                                                    isLatest
                                                        ? 'bg-base-turquoise'
                                                        : 'bg-neutral-500',
                                                )}
                                            />
                                            {!isLast && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute top-4 left-[4.5px] h-[calc(100%-0.5rem)] w-px bg-border-default"
                                                />
                                            )}
                                            <div className="min-w-0 flex-1 text-small leading-relaxed text-text-primary">
                                                <span>
                                                    {actor?.fullName ??
                                                        'Pengguna'}{' '}
                                                    {activity.action}
                                                </span>
                                                <span className="text-text-muted">
                                                    {' '}
                                                    •{' '}
                                                    {formatRelativeTime(
                                                        activity.createdAt,
                                                    )}
                                                </span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </section>
                    </>
                )}

                <Button
                    variant="outline"
                    className="mt-5 w-full"
                    disabled={!hasRoom}
                    onClick={onAskInChat}
                >
                    <MessageCircle
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    Tanya di Chat Room
                </Button>
            </div>
        </div>
    );
}
