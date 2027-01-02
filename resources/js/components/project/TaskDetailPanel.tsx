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
    Plus,
    Tag,
    Upload,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import {
    formatFileSize,
    formatRelativeTime,
    formatShortDate,
} from '@/lib/format';
import {
    taskPriorityOrder,
    taskStatusOrder,
    validateTaskDueDate,
    validateTaskTitle,
} from '@/lib/kanban';
import { cn } from '@/lib/utils';
import { AddLinkDialog } from '@/components/project/AddLinkDialog';
import { DueDatePicker } from '@/components/project/DueDatePicker';
import { getLinkHostname, LinkFavicon } from '@/components/project/LinkFavicon';
import { TaskLabelPicker } from '@/components/project/TaskLabelPicker';
import { TaskPriority } from '@/components/project/TaskPriority';
import { TaskStatusIcon } from '@/components/project/TaskStatusIcon';
import {
    deleteTaskAttachment,
    uploadTaskAttachments,
} from '@/services/dataService';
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
        | 'links'
        | 'attachments'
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
    onTaskReplaced?: (task: KanbanTask) => void;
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
    onTaskReplaced,
}: TaskDetailPanelProps) {
    const [title, setTitle] = useState(task.title);
    const [description, setDescription] = useState(task.description);
    const [titleError, setTitleError] = useState<string | null>(null);
    const [dueDateError, setDueDateError] = useState<string | null>(null);
    const [checklist, setChecklist] = useState(task.checklist);
    const [links, setLinks] = useState(task.links ?? []);
    const [linksOpen, setLinksOpen] = useState(true);
    const [attachmentsOpen, setAttachmentsOpen] = useState(true);
    const [linkDialogOpen, setLinkDialogOpen] = useState(false);
    const [isDraggingFiles, setIsDraggingFiles] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setTitle(task.title);
        setDescription(task.description);
        setTitleError(null);
        setDueDateError(null);
    }, [task.id, task.title, task.description]);

    useEffect(() => {
        setChecklist(task.checklist);
    }, [task.id, task.checklist]);

    useEffect(() => {
        setLinks(task.links ?? []);
    }, [task.id, task.links]);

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

    function addChecklistItem(): void {
        const next = [
            ...checklist,
            { id: crypto.randomUUID(), text: '', done: false },
        ];

        setChecklist(next);
        void onUpdateTask(task.id, { checklist: next });
    }

    function updateChecklistText(id: string, text: string): void {
        setChecklist((items) =>
            items.map((item) => (item.id === id ? { ...item, text } : item)),
        );
    }

    function saveChecklist(): void {
        void onUpdateTask(task.id, { checklist });
    }

    function toggleChecklistItem(itemId: string, done: boolean): void {
        const next = checklist.map((item) =>
            item.id === itemId ? { ...item, done } : item,
        );

        setChecklist(next);
        void onUpdateTask(task.id, { checklist: next });
    }

    function removeChecklistItem(itemId: string): void {
        const next = checklist.filter((item) => item.id !== itemId);

        setChecklist(next);
        void onUpdateTask(task.id, { checklist: next });
    }

    function handleAddLink(link: { title: string; url: string }): void {
        const next = [
            ...links,
            { id: crypto.randomUUID(), title: link.title, url: link.url },
        ];

        setLinks(next);
        setLinksOpen(true);
        void onUpdateTask(task.id, { links: next });
    }

    function removeLink(id: string): void {
        const next = links.filter((item) => item.id !== id);

        setLinks(next);
        void onUpdateTask(task.id, { links: next });
    }

    async function addFiles(files: File[]): Promise<void> {
        if (files.length === 0) {
            return;
        }

        const uploadedTask = await uploadTaskAttachments(task.id, files);
        if (uploadedTask && onTaskReplaced) {
            setAttachmentsOpen(true);
            onTaskReplaced(uploadedTask);

            return;
        }

        const next = [
            ...task.attachments,
            ...files.map((file) => {
                const kind: TaskAttachment['kind'] = file.type.startsWith(
                    'image/',
                )
                    ? 'image'
                    : file.type === 'application/pdf' ||
                        file.name.endsWith('.pdf')
                      ? 'pdf'
                      : 'archive';

                return {
                    id: crypto.randomUUID(),
                    name: file.name,
                    kind,
                    size: file.size,
                    url: kind === 'image' ? URL.createObjectURL(file) : null,
                };
            }),
        ];

        setAttachmentsOpen(true);
        await onUpdateTask(task.id, { attachments: next });
    }

    function handleFilesSelected(event: ChangeEvent<HTMLInputElement>): void {
        void addFiles(Array.from(event.target.files ?? []));
        event.target.value = '';
    }

    async function removeAttachment(id: string): Promise<void> {
        const target = task.attachments.find((item) => item.id === id);

        if (target?.url?.startsWith('blob:')) {
            URL.revokeObjectURL(target.url);
        }

        const updatedTask = await deleteTaskAttachment(id);
        if (updatedTask && onTaskReplaced) {
            onTaskReplaced(updatedTask);

            return;
        }

        await onUpdateTask(task.id, {
            attachments: task.attachments.filter((item) => item.id !== id),
        });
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
                    {canEdit ? (
                        <DropdownMenu
                            label="Pilih status"
                            align="start"
                            triggerClassName="group gap-2 rounded-sm text-small font-semibold text-text-primary hover:opacity-100 hover:text-base-turquoise focus-visible:ring-offset-surface-elevated"
                            trigger={
                                <>
                                    <TaskStatusIcon status={task.status} />
                                    <span className="truncate">
                                        {task.status}
                                    </span>
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="size-3.5 text-text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-[expanded=true]:opacity-100"
                                        strokeWidth={1.75}
                                    />
                                </>
                            }
                            items={taskStatusOrder.map((option) => ({
                                label: option,
                                onSelect: () =>
                                    void onUpdateTask(task.id, {
                                        status: option,
                                    }),
                            }))}
                        />
                    ) : (
                        <span className="inline-flex min-w-0 items-center gap-2 text-small font-semibold text-text-primary">
                            <TaskStatusIcon status={task.status} />
                            <span className="truncate">{task.status}</span>
                        </span>
                    )}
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
                                triggerClassName="group gap-1.5 rounded-sm text-small font-medium text-text-primary hover:opacity-100 hover:text-base-turquoise focus-visible:ring-offset-surface-elevated"
                                trigger={
                                    <>
                                        <TaskPriority
                                            priority={task.priority}
                                            className="text-small"
                                        />
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="size-3.5 text-text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-[expanded=true]:opacity-100"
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
                                <DueDatePicker
                                    value={task.dueDate}
                                    maxDate={project.deadline}
                                    onChange={(value) =>
                                        void handleDueDateChange(value ?? '')
                                    }
                                />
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
                        {canEdit ? (
                            <TaskLabelPicker
                                selected={task.labels}
                                onChange={(labels) =>
                                    void onUpdateTask(task.id, { labels })
                                }
                                align="start"
                            />
                        ) : task.labels.length > 0 ? (
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                {task.labels.map((label) => (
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
                                ))}
                            </div>
                        ) : (
                            <span className="text-small text-text-muted">
                                Belum ada label
                            </span>
                        )}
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

                {(canEdit || checklist.length > 0) && (
                    <section className="mt-5">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-small font-semibold text-text-primary">
                                Checklist
                            </h3>
                            {canEdit && (
                                <IconButton
                                    aria-label="Tambah item checklist"
                                    size="sm"
                                    onClick={addChecklistItem}
                                    className="text-text-secondary hover:text-text-primary"
                                >
                                    <Plus
                                        aria-hidden="true"
                                        className="size-4"
                                        strokeWidth={1.75}
                                    />
                                </IconButton>
                            )}
                        </div>
                        {checklist.length > 0 && (
                            <ul className="mt-2.5 flex flex-col gap-2.5">
                                {checklist.map((item) => (
                                    <li
                                        key={item.id}
                                        className="group flex items-start gap-2.5"
                                    >
                                        <button
                                            type="button"
                                            role="checkbox"
                                            aria-checked={item.done}
                                            aria-label={
                                                item.text || 'Item checklist'
                                            }
                                            disabled={!canEdit}
                                            onClick={() =>
                                                toggleChecklistItem(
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
                                        {canEdit ? (
                                            <input
                                                type="text"
                                                value={item.text}
                                                aria-label="Item checklist"
                                                placeholder="Tulis item checklist..."
                                                onChange={(event) =>
                                                    updateChecklistText(
                                                        item.id,
                                                        event.target.value,
                                                    )
                                                }
                                                onBlur={saveChecklist}
                                                className="min-w-0 flex-1 bg-transparent text-small leading-snug text-text-primary placeholder:text-text-muted focus-visible:outline-none"
                                            />
                                        ) : (
                                            <span className="text-small leading-snug text-text-primary">
                                                {item.text}
                                            </span>
                                        )}
                                        {canEdit && (
                                            <IconButton
                                                aria-label="Hapus item checklist"
                                                size="sm"
                                                onClick={() =>
                                                    removeChecklistItem(item.id)
                                                }
                                                className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                                            >
                                                <X
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </IconButton>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                )}

                {(canEdit || links.length > 0) && (
                    <section className="mt-5">
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                aria-expanded={linksOpen}
                                aria-label={
                                    linksOpen ? 'Lipat tautan' : 'Buka tautan'
                                }
                                onClick={() => setLinksOpen((value) => !value)}
                                className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            >
                                Tautan
                                {links.length > 0 && ` ${links.length}`}
                                <ChevronDown
                                    aria-hidden="true"
                                    className={cn(
                                        'size-4 text-text-muted transition-transform',
                                        linksOpen && 'rotate-180',
                                    )}
                                    strokeWidth={1.75}
                                />
                            </button>
                            {canEdit && (
                                <IconButton
                                    aria-label="Tambah tautan"
                                    size="sm"
                                    onClick={() => setLinkDialogOpen(true)}
                                    className="text-text-secondary hover:text-text-primary"
                                >
                                    <Plus
                                        aria-hidden="true"
                                        className="size-4"
                                        strokeWidth={1.75}
                                    />
                                </IconButton>
                            )}
                        </div>
                        {linksOpen &&
                            (links.length > 0 ? (
                                <div className="mt-2.5 flex flex-col gap-2.5">
                                    {links.map((link) => (
                                        <div
                                            key={link.id}
                                            className="flex items-center gap-2.5 rounded-card border border-border-default bg-surface-raised p-3"
                                        >
                                            <LinkFavicon url={link.url} />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-small font-medium text-text-primary">
                                                    {link.title ||
                                                        getLinkHostname(
                                                            link.url,
                                                        ) ||
                                                        link.url}
                                                </p>
                                                {link.title &&
                                                    getLinkHostname(
                                                        link.url,
                                                    ) && (
                                                        <p className="truncate text-caption text-text-muted">
                                                            {getLinkHostname(
                                                                link.url,
                                                            )}
                                                        </p>
                                                    )}
                                            </div>
                                            {canEdit && (
                                                <IconButton
                                                    aria-label="Hapus tautan"
                                                    size="sm"
                                                    onClick={() =>
                                                        removeLink(link.id)
                                                    }
                                                    className="shrink-0 text-text-secondary hover:text-text-primary"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                </IconButton>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-2.5 text-small text-text-muted">
                                    Belum ada tautan.
                                </p>
                            ))}
                    </section>
                )}

                {(canEdit || task.attachments.length > 0) && (
                    <section className="mt-5">
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                aria-expanded={attachmentsOpen}
                                aria-label={
                                    attachmentsOpen
                                        ? 'Lipat lampiran'
                                        : 'Buka lampiran'
                                }
                                onClick={() =>
                                    setAttachmentsOpen((value) => !value)
                                }
                                className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            >
                                Lampiran
                                {task.attachments.length > 0 &&
                                    ` ${task.attachments.length}`}
                                <ChevronDown
                                    aria-hidden="true"
                                    className={cn(
                                        'size-4 text-text-muted transition-transform',
                                        attachmentsOpen && 'rotate-180',
                                    )}
                                    strokeWidth={1.75}
                                />
                            </button>
                            {canEdit && (
                                <>
                                    <IconButton
                                        aria-label="Tambah lampiran"
                                        size="sm"
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        className="text-text-secondary hover:text-text-primary"
                                    >
                                        <Plus
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </IconButton>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        multiple
                                        className="hidden"
                                        onChange={(event) =>
                                            void handleFilesSelected(event)
                                        }
                                    />
                                </>
                            )}
                        </div>
                        {attachmentsOpen && (
                            <>
                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        onDragOver={(event) => {
                                            event.preventDefault();
                                            setIsDraggingFiles(true);
                                        }}
                                        onDragLeave={() =>
                                            setIsDraggingFiles(false)
                                        }
                                        onDrop={(event) => {
                                            event.preventDefault();
                                            setIsDraggingFiles(false);
                                            void addFiles(
                                                Array.from(
                                                    event.dataTransfer.files,
                                                ),
                                            );
                                        }}
                                        className={cn(
                                            'mt-2.5 flex w-full items-center justify-center gap-2 rounded-card border border-dashed px-3 py-5 text-small transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none',
                                            isDraggingFiles
                                                ? 'border-base-turquoise bg-surface-raised text-text-primary'
                                                : 'border-border-strong text-text-muted hover:border-base-turquoise hover:text-text-primary',
                                        )}
                                    >
                                        <Upload
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                        Klik atau seret file ke sini
                                    </button>
                                )}
                                {task.attachments.length > 0 && (
                                    <div className="mt-2.5 grid grid-cols-2 gap-3">
                                        {task.attachments.map((attachment) => {
                                            const downloadHref =
                                                attachment.downloadUrl ??
                                                attachment.url;
                                            const downloadButton =
                                                downloadHref ? (
                                                    <a
                                                        href={downloadHref}
                                                        download={
                                                            attachment.name
                                                        }
                                                        aria-label={`Unduh ${attachment.name}`}
                                                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                                    >
                                                        <Download
                                                            aria-hidden="true"
                                                            className="size-4"
                                                            strokeWidth={1.75}
                                                        />
                                                    </a>
                                                ) : (
                                                    <IconButton
                                                        aria-label={`Unduh ${attachment.name}`}
                                                        size="sm"
                                                        disabled
                                                        className="shrink-0 text-text-secondary hover:text-text-primary"
                                                    >
                                                        <Download
                                                            aria-hidden="true"
                                                            className="size-4"
                                                            strokeWidth={1.75}
                                                        />
                                                    </IconButton>
                                                );
                                            const removeButton = canEdit ? (
                                                <IconButton
                                                    aria-label={`Hapus lampiran ${attachment.name}`}
                                                    size="sm"
                                                    onClick={() =>
                                                        void removeAttachment(
                                                            attachment.id,
                                                        )
                                                    }
                                                    className="shrink-0 text-text-secondary hover:text-text-primary"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                </IconButton>
                                            ) : null;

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
                                                            alt={
                                                                attachment.name
                                                            }
                                                            className="aspect-[4/3] w-full rounded-sm bg-surface-elevated object-cover"
                                                        />
                                                        <div className="mt-2.5 flex items-center gap-2">
                                                            <AttachmentIcon
                                                                attachment={
                                                                    attachment
                                                                }
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate text-small font-medium text-text-primary">
                                                                    {
                                                                        attachment.name
                                                                    }
                                                                </p>
                                                                <p className="text-caption text-text-muted">
                                                                    {formatFileSize(
                                                                        attachment.size,
                                                                    )}
                                                                </p>
                                                            </div>
                                                            {downloadButton}
                                                            {removeButton}
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            return (
                                                <div
                                                    key={attachment.id}
                                                    className={cn(
                                                        'flex items-center gap-3 rounded-card border border-border-default bg-surface-raised p-3',
                                                        task.attachments
                                                            .length === 1 &&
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
                                                    {removeButton}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}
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

            {linkDialogOpen && (
                <AddLinkDialog
                    onSubmit={handleAddLink}
                    onClose={() => setLinkDialogOpen(false)}
                />
            )}
        </div>
    );
}
