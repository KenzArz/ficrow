import {
    Check,
    ChevronDown,
    FileArchive,
    FileText,
    Image as ImageIcon,
    Link2,
    ListChecks,
    Paperclip,
    Plus,
    Upload,
    X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { AddLinkDialog } from '@/components/project/AddLinkDialog';
import { DueDatePicker } from '@/components/project/DueDatePicker';
import { getLinkHostname, LinkFavicon } from '@/components/project/LinkFavicon';
import { TaskLabelPicker } from '@/components/project/TaskLabelPicker';
import { TaskPriority } from '@/components/project/TaskPriority';
import { TaskStatusIcon } from '@/components/project/TaskStatusIcon';
import { formatFileSize } from '@/lib/format';
import {
    taskPriorityOrder,
    taskStatusOrder,
    validateTaskDueDate,
    validateTaskTitle,
} from '@/lib/kanban';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/useFocusTrap';
import type {
    KanbanTask,
    TaskAttachment,
    TaskAttachmentKind,
    TaskPriority as TaskPriorityValue,
    TaskStatus,
} from '@/types/models';

type ChecklistDraft = {
    id: string;
    text: string;
    done: boolean;
};

type LinkDraft = {
    id: string;
    title: string;
    url: string;
};

type AttachmentDraft = Omit<TaskAttachment, 'id'> & {
    id: string;
};

type AddTaskDialogProps = {
    projectDeadline: string;
    initialStatus: TaskStatus;
    onCreate: (input: {
        title: string;
        description: string;
        status: TaskStatus;
        priority: TaskPriorityValue;
        dueDate: string | null;
        labels: string[];
        checklist: Array<{ text: string; done: boolean }>;
        links: Array<{ title: string; url: string }>;
        attachments: Array<Omit<TaskAttachment, 'id'>>;
    }) => Promise<KanbanTask | null>;
    onClose: () => void;
};

function getAttachmentKind(file: File): TaskAttachmentKind {
    if (file.type.startsWith('image/')) {
        return 'image';
    }

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        return 'pdf';
    }

    return 'archive';
}

export function AddTaskDialog({
    projectDeadline,
    initialStatus,
    onCreate,
    onClose,
}: AddTaskDialogProps) {
    const titleId = useId();
    const formId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState<TaskStatus>(initialStatus);
    const [priority, setPriority] = useState<TaskPriorityValue>('Sedang');
    const [dueDate, setDueDate] = useState('');
    const [labels, setLabels] = useState<string[]>([]);
    const [checklist, setChecklist] = useState<ChecklistDraft[]>([]);
    const [links, setLinks] = useState<LinkDraft[]>([]);
    const [attachments, setAttachments] = useState<AttachmentDraft[]>([]);
    const [checklistOpen, setChecklistOpen] = useState(false);
    const [linksOpen, setLinksOpen] = useState(false);
    const [attachmentsOpen, setAttachmentsOpen] = useState(false);
    const [linkDialogOpen, setLinkDialogOpen] = useState(false);
    const [isDraggingFiles, setIsDraggingFiles] = useState(false);
    const [titleError, setTitleError] = useState<string | null>(null);
    const [dueDateError, setDueDateError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [createAnother, setCreateAnother] = useState(false);

    useFocusTrap(dialogRef, true);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    function addChecklistItem(): void {
        setChecklist((items) => [
            ...items,
            { id: crypto.randomUUID(), text: '', done: false },
        ]);
        setChecklistOpen(true);
    }

    function handleChecklistClick(): void {
        if (!checklistOpen && checklist.length === 0) {
            addChecklistItem();

            return;
        }

        if (!checklistOpen) {
            setChecklistOpen(true);

            return;
        }

        addChecklistItem();
    }

    function updateChecklistItem(
        id: string,
        patch: Partial<Pick<ChecklistDraft, 'text' | 'done'>>,
    ): void {
        setChecklist((items) =>
            items.map((item) =>
                item.id === id ? { ...item, ...patch } : item,
            ),
        );
    }

    function removeChecklistItem(id: string): void {
        setChecklist((items) => items.filter((item) => item.id !== id));
    }

    function handleAddLink(link: { title: string; url: string }): void {
        setLinks((items) => [
            ...items,
            { id: crypto.randomUUID(), title: link.title, url: link.url },
        ]);
        setLinksOpen(true);
    }

    function removeLink(id: string): void {
        setLinks((items) => items.filter((item) => item.id !== id));
    }

    function removeAttachment(id: string): void {
        setAttachments((items) => {
            const target = items.find((item) => item.id === id);

            if (target?.url?.startsWith('blob:')) {
                URL.revokeObjectURL(target.url);
            }

            return items.filter((item) => item.id !== id);
        });
    }

    function addFiles(files: File[]): void {
        if (files.length === 0) {
            return;
        }

        const next: AttachmentDraft[] = files.map((file) => {
            const kind = getAttachmentKind(file);

            return {
                id: crypto.randomUUID(),
                name: file.name,
                kind,
                size: file.size,
                url: kind === 'image' ? URL.createObjectURL(file) : null,
            };
        });

        setAttachments((items) => [...items, ...next]);
        setAttachmentsOpen(true);
    }

    function handleFilesSelected(event: ChangeEvent<HTMLInputElement>): void {
        addFiles(Array.from(event.target.files ?? []));
        event.target.value = '';
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        const nextTitleError = validateTaskTitle(title);
        const nextDueDateError = validateTaskDueDate(
            dueDate || null,
            projectDeadline,
        );

        setTitleError(nextTitleError);
        setDueDateError(nextDueDateError);
        setFormError(null);

        if (nextTitleError || nextDueDateError) {
            return;
        }

        setIsSaving(true);

        const created = await onCreate({
            title: title.trim(),
            description: description.trim(),
            status,
            priority,
            dueDate: dueDate || null,
            labels,
            checklist: checklist
                .filter((item) => item.text.trim().length > 0)
                .map((item) => ({
                    text: item.text.trim(),
                    done: item.done,
                })),
            links: links
                .filter(
                    (item) =>
                        item.title.trim().length > 0 ||
                        item.url.trim().length > 0,
                )
                .map((item) => ({
                    title: item.title.trim(),
                    url: item.url.trim(),
                })),
            attachments: attachments.map((item) => ({
                name: item.name,
                kind: item.kind,
                size: item.size,
                url: item.url,
            })),
        });

        setIsSaving(false);

        if (!created) {
            setFormError('Gagal menambahkan tugas. Coba lagi.');

            return;
        }

        if (createAnother) {
            setTitle('');
            setDescription('');
            setDueDate('');
            setLabels([]);
            setChecklist([]);
            setLinks([]);
            setAttachments([]);
            setChecklistOpen(false);
            setLinksOpen(false);
            setAttachmentsOpen(false);
            setLinkDialogOpen(false);
            setTitleError(null);
            setDueDateError(null);

            return;
        }

        onClose();
    }

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-base-charcoal/70 p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="flex max-h-full w-full max-w-[820px] flex-col overflow-hidden rounded-card border border-border-default bg-surface-overlay"
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border-default px-5 py-3.5">
                    <h2
                        id={titleId}
                        className="font-heading text-body font-semibold text-text-primary"
                    >
                        Buat Tugas Baru
                    </h2>
                    <IconButton
                        aria-label="Tutup dialog tambah tugas"
                        size="sm"
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-5" />
                    </IconButton>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    <form
                        id={formId}
                        onSubmit={(event) => void handleSubmit(event)}
                        className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_280px]"
                        noValidate
                    >
                        <div className="flex min-h-[280px] flex-col">
                            <div className="flex flex-col gap-1">
                                <input
                                    type="text"
                                    value={title}
                                    autoFocus
                                    aria-label="Judul tugas"
                                    aria-invalid={Boolean(titleError)}
                                    placeholder="Judul tugas..."
                                    onChange={(event) => {
                                        setTitle(event.target.value);
                                        if (titleError) {
                                            setTitleError(null);
                                        }
                                    }}
                                    className="w-full border-b border-transparent bg-transparent pb-0.5 font-heading text-h4 leading-snug font-semibold text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:outline-none"
                                />
                                {titleError && (
                                    <p className="text-caption text-semantic-error-shade">
                                        {titleError}
                                    </p>
                                )}
                            </div>

                            <textarea
                                value={description}
                                rows={3}
                                aria-label="Deskripsi tugas"
                                placeholder="Tulis deskripsi atau cakupan tugas..."
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                className="mt-1.5 min-h-[88px] w-full resize-none border-b border-transparent bg-transparent pb-0.5 text-body leading-relaxed text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:outline-none"
                            />

                            {checklistOpen && (
                                <section className="mt-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-small font-semibold text-text-primary">
                                            Checklist
                                        </h3>
                                        <button
                                            type="button"
                                            aria-label="Lipat checklist"
                                            onClick={() =>
                                                setChecklistOpen(false)
                                            }
                                            className="inline-flex size-7 items-center justify-center rounded-sm text-text-muted transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                        >
                                            <ChevronDown
                                                aria-hidden="true"
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                        </button>
                                    </div>
                                    <ul className="mt-2 flex flex-col gap-2">
                                        {checklist.map((item) => (
                                            <li
                                                key={item.id}
                                                className="group flex items-center gap-2.5"
                                            >
                                                <button
                                                    type="button"
                                                    role="checkbox"
                                                    aria-checked={item.done}
                                                    aria-label={
                                                        item.text ||
                                                        'Item checklist'
                                                    }
                                                    onClick={() =>
                                                        updateChecklistItem(
                                                            item.id,
                                                            {
                                                                done: !item.done,
                                                            },
                                                        )
                                                    }
                                                    className={cn(
                                                        'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-overlay focus-visible:outline-none',
                                                        item.done
                                                            ? 'border-base-turquoise bg-base-turquoise text-base-charcoal'
                                                            : 'border-border-strong bg-transparent text-transparent',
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
                                                <input
                                                    type="text"
                                                    value={item.text}
                                                    aria-label="Item checklist"
                                                    placeholder="Tulis item checklist..."
                                                    onChange={(event) =>
                                                        updateChecklistItem(
                                                            item.id,
                                                            {
                                                                text: event
                                                                    .target
                                                                    .value,
                                                            },
                                                        )
                                                    }
                                                    className="min-w-0 flex-1 bg-transparent text-small text-text-primary placeholder:text-text-muted focus-visible:outline-none"
                                                />
                                                <IconButton
                                                    aria-label="Hapus item checklist"
                                                    size="sm"
                                                    onClick={() =>
                                                        removeChecklistItem(
                                                            item.id,
                                                        )
                                                    }
                                                    className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                </IconButton>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            {(linksOpen || links.length > 0) && (
                                <section className="mt-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            aria-expanded={linksOpen}
                                            aria-label={
                                                linksOpen
                                                    ? 'Lipat tautan'
                                                    : 'Buka tautan'
                                            }
                                            onClick={() =>
                                                setLinksOpen((value) => !value)
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                        >
                                            Tautan
                                            {links.length > 0 &&
                                                ` ${links.length}`}
                                            <ChevronDown
                                                aria-hidden="true"
                                                className={cn(
                                                    'size-4 text-text-muted transition-transform',
                                                    linksOpen && 'rotate-180',
                                                )}
                                                strokeWidth={1.75}
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Tambah tautan"
                                            onClick={() =>
                                                setLinkDialogOpen(true)
                                            }
                                            className="inline-flex size-7 items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                        >
                                            <Plus
                                                aria-hidden="true"
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                        </button>
                                    </div>
                                    {linksOpen && (
                                        <div className="mt-2 flex flex-col gap-2">
                                            {links.map((link) => (
                                                <div
                                                    key={link.id}
                                                    className="flex items-center gap-2.5 rounded-card border border-border-strong bg-surface-overlay p-2.5"
                                                >
                                                    <LinkFavicon
                                                        url={link.url}
                                                    />
                                                    <div className="flex min-w-0 flex-1 flex-col">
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
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </section>
                            )}

                            {(attachmentsOpen || attachments.length > 0) && (
                                <section className="mt-3">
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
                                                setAttachmentsOpen(
                                                    (value) => !value,
                                                )
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                        >
                                            Lampiran
                                            {attachments.length > 0 &&
                                                ` ${attachments.length}`}
                                            <ChevronDown
                                                aria-hidden="true"
                                                className={cn(
                                                    'size-4 text-text-muted transition-transform',
                                                    attachmentsOpen &&
                                                        'rotate-180',
                                                )}
                                                strokeWidth={1.75}
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Tambah lampiran"
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                            className="inline-flex size-7 items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                        >
                                            <Plus
                                                aria-hidden="true"
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                        </button>
                                    </div>
                                    {attachmentsOpen && (
                                        <>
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
                                                    addFiles(
                                                        Array.from(
                                                            event.dataTransfer
                                                                .files,
                                                        ),
                                                    );
                                                }}
                                                className={cn(
                                                    'mt-2 flex w-full items-center justify-center gap-2 rounded-card border border-dashed px-3 py-4 text-small transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none',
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
                                            {attachments.length > 0 && (
                                                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                    {attachments.map(
                                                        (attachment) => (
                                                            <div
                                                                key={
                                                                    attachment.id
                                                                }
                                                                className="relative overflow-hidden rounded-card border border-border-strong bg-surface-overlay p-2.5"
                                                            >
                                                                {attachment.kind ===
                                                                    'image' &&
                                                                    attachment.url && (
                                                                        <img
                                                                            src={
                                                                                attachment.url
                                                                            }
                                                                            alt={
                                                                                attachment.name
                                                                            }
                                                                            className="mb-2 aspect-[16/9] w-full rounded-sm bg-surface-elevated object-cover"
                                                                        />
                                                                    )}
                                                                <div className="flex items-center gap-2.5">
                                                                    {attachment.kind ===
                                                                    'pdf' ? (
                                                                        <FileText
                                                                            aria-hidden="true"
                                                                            className="size-6 shrink-0 text-text-secondary"
                                                                            strokeWidth={
                                                                                1.5
                                                                            }
                                                                        />
                                                                    ) : attachment.kind ===
                                                                      'image' ? (
                                                                        <ImageIcon
                                                                            aria-hidden="true"
                                                                            className="size-4 shrink-0 text-text-secondary"
                                                                            strokeWidth={
                                                                                1.75
                                                                            }
                                                                        />
                                                                    ) : (
                                                                        <FileArchive
                                                                            aria-hidden="true"
                                                                            className="size-6 shrink-0 text-text-secondary"
                                                                            strokeWidth={
                                                                                1.5
                                                                            }
                                                                        />
                                                                    )}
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
                                                                    <IconButton
                                                                        aria-label={`Hapus lampiran ${attachment.name}`}
                                                                        size="sm"
                                                                        onClick={() =>
                                                                            removeAttachment(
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
                                                                </div>
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </section>
                            )}

                            <div className="mt-auto pt-4">
                                <div className="inline-flex items-center gap-0.5 rounded-card border border-border-default bg-surface-raised p-1">
                                    <button
                                        type="button"
                                        onClick={handleChecklistClick}
                                        className="inline-flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-caption font-medium text-text-primary transition-colors hover:bg-surface-overlay focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    >
                                        <ListChecks
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                        Checklist
                                    </button>
                                    <span
                                        aria-hidden="true"
                                        className="mx-0.5 h-5 w-px bg-border-default"
                                    />
                                    <button
                                        type="button"
                                        aria-label="Tambah tautan"
                                        onClick={() => setLinkDialogOpen(true)}
                                        className="inline-flex size-8 items-center justify-center rounded-sm text-text-primary transition-colors hover:bg-surface-overlay focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    >
                                        <Link2
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </button>
                                    <span
                                        aria-hidden="true"
                                        className="mx-0.5 h-5 w-px bg-border-default"
                                    />
                                    <button
                                        type="button"
                                        aria-label="Tambah lampiran"
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        className="inline-flex size-8 items-center justify-center rounded-sm text-text-primary transition-colors hover:bg-surface-overlay focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    >
                                        <Paperclip
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </button>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    className="hidden"
                                    onChange={handleFilesSelected}
                                />
                            </div>
                        </div>

                        <aside className="flex min-h-[280px] flex-col rounded-card bg-surface-elevated p-4">
                            <h3 className="text-small font-semibold text-text-primary">
                                Properti
                            </h3>

                            <div className="mt-3 flex flex-col gap-2.5">
                                <div className="grid grid-cols-[54px_minmax(0,1fr)] items-center gap-2">
                                    <span className="text-caption text-text-muted">
                                        Status
                                    </span>
                                    <DropdownMenu
                                        label="Pilih status"
                                        align="start"
                                        triggerClassName="gap-1.5 rounded-sm text-small font-medium text-text-primary hover:opacity-100 hover:text-base-turquoise focus-visible:ring-offset-surface-elevated"
                                        trigger={
                                            <>
                                                <TaskStatusIcon
                                                    status={status}
                                                />
                                                <span>{status}</span>
                                                <ChevronDown
                                                    aria-hidden="true"
                                                    className="size-3.5 text-text-muted"
                                                    strokeWidth={1.75}
                                                />
                                            </>
                                        }
                                        items={taskStatusOrder.map(
                                            (option) => ({
                                                label: option,
                                                onSelect: () =>
                                                    setStatus(option),
                                            }),
                                        )}
                                    />
                                </div>

                                <div className="grid grid-cols-[54px_minmax(0,1fr)] items-center gap-2">
                                    <span className="text-caption text-text-muted">
                                        Prioritas
                                    </span>
                                    <DropdownMenu
                                        label="Pilih prioritas"
                                        align="start"
                                        triggerClassName="gap-1.5 rounded-sm text-small font-medium text-text-primary hover:opacity-100 hover:text-base-turquoise focus-visible:ring-offset-surface-elevated"
                                        trigger={
                                            <>
                                                <TaskPriority
                                                    priority={priority}
                                                    className="text-small"
                                                />
                                                <ChevronDown
                                                    aria-hidden="true"
                                                    className="size-3.5 text-text-muted"
                                                    strokeWidth={1.75}
                                                />
                                            </>
                                        }
                                        items={taskPriorityOrder.map(
                                            (option) => ({
                                                label: option,
                                                onSelect: () =>
                                                    setPriority(option),
                                            }),
                                        )}
                                    />
                                </div>

                                <div className="grid grid-cols-[54px_minmax(0,1fr)] items-start gap-2">
                                    <span className="text-caption leading-6 text-text-muted">
                                        Tenggat
                                    </span>
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <DueDatePicker
                                            value={dueDate || null}
                                            maxDate={projectDeadline}
                                            chevronAlwaysVisible
                                            onChange={(value) => {
                                                setDueDate(value ?? '');
                                                setDueDateError(null);
                                            }}
                                        />
                                        {dueDateError && (
                                            <p className="text-caption text-semantic-error-shade">
                                                {dueDateError}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-[54px_minmax(0,1fr)] items-start gap-2">
                                    <span className="text-caption leading-6 text-text-muted">
                                        Label
                                    </span>
                                    <TaskLabelPicker
                                        selected={labels}
                                        onChange={setLabels}
                                        align="end"
                                        chevronAlwaysVisible
                                    />
                                </div>
                            </div>
                        </aside>

                        {formError && (
                            <p className="text-caption text-semantic-error-shade md:col-span-2">
                                {formError}
                            </p>
                        )}
                    </form>
                </div>

                <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-border-default px-5 py-3.5">
                    <button
                        type="button"
                        role="switch"
                        aria-checked={createAnother}
                        onClick={() => setCreateAnother((value) => !value)}
                        className="inline-flex items-center gap-2.5 rounded-sm text-small text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-overlay focus-visible:outline-none"
                    >
                        <span
                            className={cn(
                                'flex h-5 w-9 items-center rounded-pill p-1 transition-colors',
                                createAnother
                                    ? 'justify-end bg-base-turquoise'
                                    : 'justify-start border border-border-default bg-surface-raised',
                            )}
                        >
                            <span className="size-3 rounded-pill bg-base-white" />
                        </span>
                        Buat lagi
                    </button>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outlineNeutral"
                            size="md"
                            className="rounded-sm"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form={formId}
                            variant="primary"
                            size="md"
                            className="rounded-sm"
                            disabled={isSaving}
                        >
                            {isSaving ? 'Menyimpan...' : 'Buat Tugas'}
                        </Button>
                    </div>
                </footer>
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
