import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatDate } from '@/lib/format';
import {
    nextTaskCode,
    taskPriorityOrder,
    taskStatusOrder,
    validateTaskDueDate,
    validateTaskTitle,
} from '@/lib/kanban';
import { useFocusTrap } from '@/lib/useFocusTrap';
import type {
    AppUser,
    KanbanTask,
    TaskPriority,
    TaskStatus,
} from '@/types/models';

type ChecklistDraft = {
    id: string;
    text: string;
};

type AddTaskDialogProps = {
    projectDeadline: string;
    initialStatus: TaskStatus;
    tasks: KanbanTask[];
    assignee: AppUser | null;
    onCreate: (input: {
        title: string;
        description: string;
        status: TaskStatus;
        priority: TaskPriority;
        dueDate: string | null;
        checklist: Array<{ text: string; done: boolean }>;
    }) => Promise<KanbanTask | null>;
    onClose: () => void;
};

const inputClassName =
    'h-9 w-full rounded-sm border border-border-default bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise/30 focus-visible:outline-none';

const labelClassName = 'text-small font-medium text-text-secondary';

export function AddTaskDialog({
    projectDeadline,
    initialStatus,
    tasks,
    assignee,
    onCreate,
    onClose,
}: AddTaskDialogProps) {
    const titleId = useId();
    const formId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState<TaskStatus>(initialStatus);
    const [priority, setPriority] = useState<TaskPriority>('Sedang');
    const [dueDate, setDueDate] = useState('');
    const [checklist, setChecklist] = useState<ChecklistDraft[]>([]);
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
            { id: crypto.randomUUID(), text: '' },
        ]);
    }

    function updateChecklistItem(id: string, text: string): void {
        setChecklist((items) =>
            items.map((item) => (item.id === id ? { ...item, text } : item)),
        );
    }

    function removeChecklistItem(id: string): void {
        setChecklist((items) => items.filter((item) => item.id !== id));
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
            checklist: checklist
                .filter((item) => item.text.trim().length > 0)
                .map((item) => ({ text: item.text.trim(), done: false })),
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
            setChecklist([]);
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
                className="flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-card border border-border-default bg-surface-elevated"
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border-default px-5 py-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <h2
                            id={titleId}
                            className="font-heading text-h5 font-semibold text-text-primary"
                        >
                            Tambah Tugas Baru
                        </h2>
                        <span className="inline-flex h-6 shrink-0 items-center rounded-sm border border-border-default bg-surface-raised px-2 text-caption font-medium text-text-secondary">
                            {nextTaskCode(tasks)}
                        </span>
                    </div>
                    <IconButton
                        aria-label="Tutup dialog tambah tugas"
                        size="sm"
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    <form
                        id={formId}
                        onSubmit={(event) => void handleSubmit(event)}
                        className="flex flex-col gap-4"
                        noValidate
                    >
                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor={`${formId}-title`}
                                className={labelClassName}
                            >
                                Judul Tugas{' '}
                                <span className="text-semantic-error-base">
                                    *
                                </span>
                            </label>
                            <input
                                id={`${formId}-title`}
                                type="text"
                                value={title}
                                autoFocus
                                aria-invalid={Boolean(titleError)}
                                placeholder="Contoh: Slicing halaman utama & responsif"
                                onChange={(event) => {
                                    setTitle(event.target.value);
                                    if (titleError) {
                                        setTitleError(null);
                                    }
                                }}
                                className={inputClassName}
                            />
                            {titleError && (
                                <p className="text-caption text-semantic-error-shade">
                                    {titleError}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor={`${formId}-description`}
                                className={labelClassName}
                            >
                                Deskripsi
                            </label>
                            <textarea
                                id={`${formId}-description`}
                                value={description}
                                rows={4}
                                placeholder="Jelaskan cakupan, instruksi, atau hasil yang diharapkan dari tugas ini..."
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                className="w-full resize-none rounded-sm border border-border-default bg-surface-page px-3 py-2 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise/30 focus-visible:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor={`${formId}-status`}
                                    className={labelClassName}
                                >
                                    Kolom / Status
                                </label>
                                <select
                                    id={`${formId}-status`}
                                    value={status}
                                    onChange={(event) =>
                                        setStatus(
                                            event.target.value as TaskStatus,
                                        )
                                    }
                                    className={inputClassName}
                                >
                                    {taskStatusOrder.map((option) => (
                                        <option key={option} value={option}>
                                            {option}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor={`${formId}-priority`}
                                    className={labelClassName}
                                >
                                    Prioritas
                                </label>
                                <select
                                    id={`${formId}-priority`}
                                    value={priority}
                                    onChange={(event) =>
                                        setPriority(
                                            event.target.value as TaskPriority,
                                        )
                                    }
                                    className={inputClassName}
                                >
                                    {taskPriorityOrder.map((option) => (
                                        <option key={option} value={option}>
                                            {option}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor={`${formId}-due-date`}
                                    className={labelClassName}
                                >
                                    Tenggat Waktu
                                </label>
                                <input
                                    id={`${formId}-due-date`}
                                    type="date"
                                    value={dueDate}
                                    max={projectDeadline}
                                    aria-invalid={Boolean(dueDateError)}
                                    onChange={(event) => {
                                        setDueDate(event.target.value);
                                        if (dueDateError) {
                                            setDueDateError(null);
                                        }
                                    }}
                                    className={inputClassName}
                                />
                                {dueDateError ? (
                                    <p className="text-caption text-semantic-error-shade">
                                        {dueDateError}
                                    </p>
                                ) : (
                                    <p className="text-caption text-text-muted">
                                        Tenggat proyek:{' '}
                                        {formatDate(projectDeadline)}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <span className={labelClassName}>
                                Checklist (Opsional)
                            </span>
                            {checklist.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-2"
                                >
                                    <input
                                        type="text"
                                        value={item.text}
                                        aria-label="Item checklist"
                                        placeholder="Tulis item checklist"
                                        onChange={(event) =>
                                            updateChecklistItem(
                                                item.id,
                                                event.target.value,
                                            )
                                        }
                                        className={inputClassName}
                                    />
                                    <IconButton
                                        aria-label="Hapus item checklist"
                                        size="sm"
                                        onClick={() =>
                                            removeChecklistItem(item.id)
                                        }
                                    >
                                        <Trash2
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </IconButton>
                                </div>
                            ))}
                            <button
                                type="button"
                                onClick={addChecklistItem}
                                className="inline-flex items-center gap-1.5 self-start rounded-sm px-1 py-1 text-small font-medium text-text-secondary transition-colors hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                            >
                                <Plus
                                    aria-hidden="true"
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                Tambah item checklist
                            </button>
                        </div>

                        {assignee && (
                            <div className="flex flex-col gap-1.5">
                                <span className={labelClassName}>
                                    Penugasan
                                </span>
                                <div className="flex flex-wrap items-center gap-2 text-small text-text-secondary">
                                    <span>Ditugaskan ke:</span>
                                    <Avatar
                                        src={assignee.avatarUrl}
                                        alt=""
                                        name={assignee.fullName}
                                        size="xs"
                                        className="size-5"
                                    />
                                    <span className="font-medium text-text-primary">
                                        {assignee.fullName}
                                    </span>
                                    <span className="rounded-sm border border-border-default bg-surface-raised px-1.5 py-0.5 text-caption text-text-secondary">
                                        Freelancer
                                    </span>
                                </div>
                            </div>
                        )}

                        {formError && (
                            <p className="text-caption text-semantic-error-shade">
                                {formError}
                            </p>
                        )}
                    </form>
                </div>

                <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border-default px-5 py-4">
                    <label className="inline-flex items-center gap-2 text-small text-text-secondary">
                        <input
                            type="checkbox"
                            checked={createAnother}
                            onChange={(event) =>
                                setCreateAnother(event.target.checked)
                            }
                            className="size-4 accent-base-turquoise"
                        />
                        Buat tugas lainnya
                    </label>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outlineNeutral"
                            size="sm"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form={formId}
                            variant="primary"
                            size="sm"
                            disabled={isSaving}
                        >
                            {isSaving ? 'Menyimpan...' : 'Tambah Tugas'}
                        </Button>
                    </div>
                </footer>
            </div>
        </div>
    );
}
