import { ArrowLeft, Check, ChevronDown, Pencil, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { taskLabelPresets } from '@/lib/kanban';
import { cn } from '@/lib/utils';

type LabelColorOption = {
    className: string;
};

type LabelColorStyle = {
    className: string;
    textClass: 'text-base-white';
};

const labelColorOptions: LabelColorOption[] = [
    { className: 'bg-turquoise-300' },
    { className: 'bg-accent-amber' },
    { className: 'bg-accent-coral' },
    { className: 'bg-accent-violet' },
    { className: 'bg-accent-periwinkle' },
    { className: 'bg-turquoise-400' },
    { className: 'bg-semantic-success-base' },
    { className: 'bg-semantic-info-base' },
    { className: 'bg-semantic-warning-base' },
    { className: 'bg-semantic-error-base' },
    { className: 'bg-neutral-400' },
    { className: 'bg-turquoise-600' },
    { className: 'bg-turquoise-800' },
    { className: 'bg-neutral-700' },
    { className: 'bg-neutral-600' },
];

const labelColorOverrides = new Map<string, string | null>();
const customTaskLabels: string[] = [];

function getColorStyle(colorClass: string): LabelColorStyle {
    return { className: colorClass, textClass: 'text-base-white' };
}

function getLabelColorOption(
    label: string,
    index: number,
): LabelColorStyle | null {
    if (labelColorOverrides.has(label)) {
        const color = labelColorOverrides.get(label);

        return color ? getColorStyle(color) : null;
    }

    const length = labelColorOptions.length;
    const normalized = ((index % length) + length) % length;

    return getColorStyle(labelColorOptions[normalized].className);
}

function setLabelColor(label: string, colorClass: string | null): void {
    labelColorOverrides.set(label, colorClass);
}

function registerCustomLabel(label: string): void {
    if (
        !taskLabelPresets.includes(label) &&
        !customTaskLabels.includes(label)
    ) {
        customTaskLabels.push(label);
    }
}

type TaskLabelPickerProps = {
    selected: string[];
    onChange: (labels: string[]) => void;
    align?: 'start' | 'end';
    chevronAlwaysVisible?: boolean;
};

type PanelPlacement = {
    left: number;
    top: number;
    maxHeight: number;
    above: boolean;
};

const visibleLimit = 8;

export function TaskLabelPicker({
    selected,
    onChange,
    align = 'start',
    chevronAlwaysVisible = false,
}: TaskLabelPickerProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const editorTitleId = useId();
    const [open, setOpen] = useState(false);
    const [placement, setPlacement] = useState<PanelPlacement | null>(null);
    const [search, setSearch] = useState('');
    const [showAll, setShowAll] = useState(false);
    const [view, setView] = useState<'list' | 'create' | 'edit'>('list');
    const [editingLabel, setEditingLabel] = useState<string | null>(null);
    const [editorTitle, setEditorTitle] = useState('');
    const [editorColor, setEditorColor] = useState<string | null>(null);
    const [, setCatalogVersion] = useState(0);

    const catalog = Array.from(
        new Set([...taskLabelPresets, ...customTaskLabels, ...selected]),
    );
    const filteredLabels = catalog.filter((label) =>
        label.toLowerCase().includes(search.trim().toLowerCase()),
    );
    const visibleLabels = showAll
        ? filteredLabels
        : filteredLabels.slice(0, visibleLimit);

    function openPanel(): void {
        const rect = triggerRef.current?.getBoundingClientRect();

        if (!rect) {
            return;
        }

        const width = 280;
        const maxHeight = Math.min(420, window.innerHeight - 16);
        const spaceLeft = rect.left - width - 8;

        setSearch('');
        setShowAll(false);
        setView('list');
        setEditingLabel(null);

        if (spaceLeft >= 8) {
            const top = Math.min(
                Math.max(8, rect.top - 8),
                window.innerHeight - maxHeight - 8,
            );

            setPlacement({ left: spaceLeft, top, maxHeight, above: false });
            setOpen(true);

            return;
        }

        const preferredLeft = align === 'end' ? rect.right - width : rect.left;
        const left = Math.min(
            Math.max(8, preferredLeft),
            window.innerWidth - width - 8,
        );
        const spaceBelow = window.innerHeight - rect.bottom - 16;
        const spaceAbove = rect.top - 16;
        const above = spaceBelow < 300 && spaceAbove > spaceBelow;

        setPlacement({
            left,
            top: above ? rect.top - 8 : rect.bottom + 8,
            maxHeight: Math.max(
                180,
                Math.min(420, above ? spaceAbove : spaceBelow),
            ),
            above,
        });
        setOpen(true);
    }

    useEffect(() => {
        if (!open) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            if (
                event.target instanceof Node &&
                !rootRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
            }
        };

        const handleScroll = (event: Event) => {
            if (
                event.target instanceof Node &&
                panelRef.current?.contains(event.target)
            ) {
                return;
            }

            setOpen(false);
        };

        const handleResize = () => setOpen(false);

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown, true);
        window.addEventListener('scroll', handleScroll, true);
        window.addEventListener('resize', handleResize);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown, true);
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleResize);
        };
    }, [open]);

    function toggleLabel(label: string): void {
        onChange(
            selected.includes(label)
                ? selected.filter((item) => item !== label)
                : [...selected, label],
        );
    }

    function startCreate(): void {
        setView('create');
        setEditingLabel(null);
        setEditorTitle('');
        setEditorColor(labelColorOptions[0].className);
    }

    function startEdit(label: string): void {
        const colorOption = getLabelColorOption(label, catalog.indexOf(label));

        setView('edit');
        setEditingLabel(label);
        setEditorTitle(label);
        setEditorColor(colorOption?.className ?? null);
    }

    function saveEditor(): void {
        const trimmed = editorTitle.trim();

        if (!trimmed) {
            return;
        }

        if (view === 'edit' && editingLabel) {
            const previous = editingLabel;

            if (trimmed !== previous) {
                registerCustomLabel(trimmed);

                if (labelColorOverrides.has(previous)) {
                    labelColorOverrides.delete(previous);
                }

                onChange(
                    selected.map((label) =>
                        label === previous ? trimmed : label,
                    ),
                );
            }

            setLabelColor(trimmed, editorColor);
        } else {
            registerCustomLabel(trimmed);
            setLabelColor(trimmed, editorColor);

            if (!selected.includes(trimmed)) {
                onChange([...selected, trimmed]);
            }

            setShowAll(true);
        }

        setCatalogVersion((version) => version + 1);
        setView('list');
        setEditingLabel(null);
    }

    return (
        <div
            ref={rootRef}
            className="group flex min-w-0 flex-wrap items-center gap-1.5"
        >
            {selected.length > 0 ? (
                selected.map((label) => {
                    const colorOption = getLabelColorOption(
                        label,
                        catalog.indexOf(label),
                    );

                    return (
                        <span
                            key={label}
                            className={cn(
                                'inline-flex h-5 items-center rounded-sm px-2 text-caption font-medium',
                                colorOption
                                    ? `${colorOption.className} ${colorOption.textClass}`
                                    : 'border border-dashed border-border-default bg-surface-page text-text-primary',
                            )}
                        >
                            {label}
                        </span>
                    );
                })
            ) : (
                <span className="text-small text-text-muted">
                    Belum ada label
                </span>
            )}
            <button
                ref={triggerRef}
                type="button"
                aria-label="Pilih label"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => {
                    if (open) {
                        setOpen(false);
                    } else {
                        openPanel();
                    }
                }}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-text-muted transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
            >
                <ChevronDown
                    aria-hidden="true"
                    className={cn(
                        'size-3.5 transition-opacity',
                        open || chevronAlwaysVisible
                            ? 'opacity-100'
                            : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100',
                    )}
                    strokeWidth={1.75}
                />
            </button>

            {open && placement && (
                <div
                    ref={panelRef}
                    role="dialog"
                    aria-label="Pilih label"
                    style={{
                        left: placement.left,
                        top: placement.top,
                        maxHeight: placement.maxHeight,
                        transform: placement.above
                            ? 'translateY(-100%)'
                            : undefined,
                    }}
                    className="fixed z-[60] flex w-[280px] flex-col rounded-card border border-border-default bg-surface-elevated p-3"
                >
                    {view === 'list' ? (
                        <>
                            <div className="flex shrink-0 items-center justify-between gap-2">
                                <span className="flex-1 text-center text-small font-semibold text-text-primary">
                                    Label
                                </span>
                                <IconButton
                                    aria-label="Tutup pilihan label"
                                    size="sm"
                                    onClick={() => setOpen(false)}
                                    className="absolute top-2 right-2"
                                >
                                    <X aria-hidden="true" className="size-4" />
                                </IconButton>
                            </div>

                            <input
                                type="text"
                                value={search}
                                aria-label="Cari label"
                                placeholder="Cari label..."
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                className="mt-3 h-8 w-full shrink-0 rounded-sm border border-border-default bg-surface-page px-2.5 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:outline-none"
                            />

                            <p className="mt-3 shrink-0 text-caption text-text-muted">
                                Label
                            </p>

                            <ul className="mt-1.5 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
                                {visibleLabels.map((label) => {
                                    const isSelected = selected.includes(label);
                                    const colorOption = getLabelColorOption(
                                        label,
                                        catalog.indexOf(label),
                                    );

                                    return (
                                        <li
                                            key={label}
                                            className="flex items-center gap-2"
                                        >
                                            <button
                                                type="button"
                                                role="checkbox"
                                                aria-checked={isSelected}
                                                aria-label={`Pilih label ${label}`}
                                                onClick={() =>
                                                    toggleLabel(label)
                                                }
                                                className={cn(
                                                    'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                                                    isSelected
                                                        ? 'border-base-turquoise bg-base-turquoise text-base-charcoal'
                                                        : 'border-border-strong bg-transparent text-transparent',
                                                )}
                                            >
                                                {isSelected && (
                                                    <Check
                                                        aria-hidden="true"
                                                        className="size-3"
                                                        strokeWidth={3}
                                                    />
                                                )}
                                            </button>
                                            <span
                                                className={cn(
                                                    'flex h-7 min-w-0 flex-1 items-center truncate rounded-sm px-2.5 text-small font-medium',
                                                    colorOption
                                                        ? `${colorOption.className} ${colorOption.textClass}`
                                                        : 'border border-dashed border-border-default bg-transparent text-text-primary',
                                                )}
                                            >
                                                {label}
                                            </span>
                                            <IconButton
                                                aria-label={`Edit label ${label}`}
                                                size="sm"
                                                onClick={() => startEdit(label)}
                                                className="shrink-0 text-text-secondary hover:text-text-primary"
                                            >
                                                <Pencil
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                    strokeWidth={1.75}
                                                />
                                            </IconButton>
                                        </li>
                                    );
                                })}
                            </ul>

                            {filteredLabels.length > visibleLimit &&
                                !showAll && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAll(true)}
                                        className="mt-2 inline-flex h-8 w-full shrink-0 items-center justify-center rounded-sm border border-border-default text-small text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    >
                                        Tampilkan label lainnya
                                    </button>
                                )}

                            <button
                                type="button"
                                onClick={startCreate}
                                className="mt-2 inline-flex h-8 w-full shrink-0 items-center justify-center rounded-sm border border-border-default text-small text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            >
                                Buat label baru
                            </button>
                        </>
                    ) : (
                        <>
                            <div className="flex shrink-0 items-center justify-between gap-2">
                                <IconButton
                                    aria-label="Kembali ke daftar label"
                                    size="sm"
                                    onClick={() => setView('list')}
                                >
                                    <ArrowLeft
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </IconButton>
                                <span className="flex-1 text-center text-small font-semibold text-text-primary">
                                    {view === 'create'
                                        ? 'Buat label'
                                        : 'Edit label'}
                                </span>
                                <IconButton
                                    aria-label="Tutup pilihan label"
                                    size="sm"
                                    onClick={() => setOpen(false)}
                                >
                                    <X aria-hidden="true" className="size-4" />
                                </IconButton>
                            </div>

                            <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
                                {editorColor ? (
                                    <div
                                        className={cn(
                                            'flex h-8 w-full shrink-0 items-center truncate rounded-sm px-2.5 text-small font-medium',
                                            getColorStyle(editorColor)
                                                .className,
                                            getColorStyle(editorColor)
                                                .textClass,
                                        )}
                                    >
                                        {editorTitle}
                                    </div>
                                ) : (
                                    <div className="flex h-8 w-full shrink-0 items-center truncate rounded-sm border border-dashed border-border-default bg-surface-page px-2.5 text-small font-medium text-text-primary">
                                        {editorTitle}
                                    </div>
                                )}

                                <div className="flex shrink-0 flex-col gap-1.5">
                                    <label
                                        htmlFor={editorTitleId}
                                        className="text-caption text-text-muted"
                                    >
                                        Judul
                                    </label>
                                    <input
                                        id={editorTitleId}
                                        type="text"
                                        value={editorTitle}
                                        autoFocus
                                        aria-label="Judul label"
                                        placeholder="Judul label..."
                                        onChange={(event) =>
                                            setEditorTitle(event.target.value)
                                        }
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter') {
                                                event.preventDefault();
                                                saveEditor();
                                            }
                                        }}
                                        className="h-8 w-full rounded-sm border border-border-default bg-surface-page px-2.5 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:outline-none"
                                    />
                                </div>

                                <div className="shrink-0">
                                    <p className="text-caption text-text-muted">
                                        Pilih warna
                                    </p>
                                    <div className="mt-2 grid grid-cols-5 gap-2">
                                        {labelColorOptions.map(
                                            (option, index) => {
                                                const isSelected =
                                                    editorColor ===
                                                    option.className;

                                                return (
                                                    <button
                                                        key={option.className}
                                                        type="button"
                                                        aria-label={`Pilih warna ${index + 1}`}
                                                        aria-pressed={
                                                            isSelected
                                                        }
                                                        onClick={() =>
                                                            setEditorColor(
                                                                option.className,
                                                            )
                                                        }
                                                        className={cn(
                                                            'flex h-8 items-center justify-center rounded-sm transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                                                            option.className,
                                                            isSelected &&
                                                                'ring-2 ring-base-turquoise ring-offset-2 ring-offset-surface-elevated',
                                                        )}
                                                    >
                                                        {isSelected && (
                                                            <Check
                                                                aria-hidden="true"
                                                                className="size-4 text-base-white"
                                                                strokeWidth={3}
                                                            />
                                                        )}
                                                    </button>
                                                );
                                            },
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setEditorColor(null)}
                                    className="inline-flex h-8 w-full shrink-0 items-center justify-center gap-1.5 rounded-sm border border-border-default text-small text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                >
                                    <X
                                        aria-hidden="true"
                                        className="size-3.5"
                                        strokeWidth={1.75}
                                    />
                                    Hapus warna
                                </button>

                                <Button
                                    variant="primary"
                                    size="sm"
                                    className="w-full shrink-0 rounded-sm"
                                    disabled={!editorTitle.trim()}
                                    onClick={saveEditor}
                                >
                                    {view === 'create' ? 'Buat' : 'Simpan'}
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
