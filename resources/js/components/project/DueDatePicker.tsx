import { ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

const weekdayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toDateString(year: number, month: number, day: number): string {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDate(value: string | null): {
    year: number;
    month: number;
    day: number;
} | null {
    if (!value) {
        return null;
    }

    const [year, month, day] = value.slice(0, 10).split('-').map(Number);

    if (!year || !month || !day) {
        return null;
    }

    return { year, month: month - 1, day };
}

function getTodayString(): string {
    const today = new Date();

    return toDateString(today.getFullYear(), today.getMonth(), today.getDate());
}

type Placement = {
    left: number;
    top: number;
    maxHeight: number;
    above: boolean;
};

type DueDatePickerProps = {
    value: string | null;
    maxDate: string;
    onChange: (value: string | null) => void;
    chevronAlwaysVisible?: boolean;
};

const popupWidth = 288;

export function DueDatePicker({
    value,
    maxDate,
    onChange,
    chevronAlwaysVisible = false,
}: DueDatePickerProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [placement, setPlacement] = useState<Placement | null>(null);
    const parsed = parseDate(value);
    const today = parseDate(getTodayString());
    const [viewYear, setViewYear] = useState(
        parsed?.year ?? today?.year ?? 2027,
    );
    const [viewMonth, setViewMonth] = useState(
        parsed?.month ?? today?.month ?? 0,
    );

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

    function openPanel(): void {
        const rect = triggerRef.current?.getBoundingClientRect();

        if (!rect) {
            return;
        }

        const target = parseDate(value) ?? parseDate(getTodayString());

        if (target) {
            setViewYear(target.year);
            setViewMonth(target.month);
        }

        const preferredLeft = rect.left;
        const left = Math.min(
            Math.max(8, preferredLeft),
            window.innerWidth - popupWidth - 8,
        );
        const spaceBelow = window.innerHeight - rect.bottom - 16;
        const spaceAbove = rect.top - 16;
        const above = spaceBelow < 320 && spaceAbove > spaceBelow;

        setPlacement({
            left,
            top: above ? rect.top - 8 : rect.bottom + 8,
            maxHeight: Math.max(
                220,
                Math.min(380, above ? spaceAbove : spaceBelow),
            ),
            above,
        });
        setOpen(true);
    }

    function moveMonth(delta: number): void {
        const next = new Date(viewYear, viewMonth + delta, 1);

        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
    }

    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<number | null> = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];

    while (cells.length < 42) {
        cells.push(null);
    }

    const currentYear = today?.year ?? 2027;
    const deadlineYear = parseDate(maxDate)?.year ?? currentYear;
    const minYear = Math.min(currentYear - 2, viewYear);
    const maxYear = Math.max(currentYear + 3, deadlineYear);
    const years = Array.from(
        { length: maxYear - minYear + 1 },
        (_, index) => minYear + index,
    );
    const todayString = getTodayString();

    return (
        <div ref={rootRef} className="group relative inline-flex">
            <button
                ref={triggerRef}
                type="button"
                aria-label="Pilih tenggat"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => {
                    if (open) {
                        setOpen(false);
                    } else {
                        openPanel();
                    }
                }}
                className="inline-flex w-fit items-center gap-2 rounded-sm text-small font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
            >
                <Clock
                    aria-hidden="true"
                    className="size-4 text-text-secondary"
                    strokeWidth={1.75}
                />
                {value ? formatShortDate(value) : 'Atur tenggat'}
                <ChevronDown
                    aria-hidden="true"
                    className={cn(
                        'size-3.5 text-text-muted transition-opacity',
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
                    aria-label="Pilih tenggat"
                    style={{
                        left: placement.left,
                        top: placement.top,
                        maxHeight: placement.maxHeight,
                        transform: placement.above
                            ? 'translateY(-100%)'
                            : undefined,
                    }}
                    className="fixed z-[60] flex w-[288px] flex-col overflow-y-auto rounded-card border border-border-default bg-surface-elevated p-3"
                >
                    <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                            <div className="relative">
                                <select
                                    value={viewMonth}
                                    aria-label="Bulan"
                                    onChange={(event) =>
                                        setViewMonth(Number(event.target.value))
                                    }
                                    className="h-8 appearance-none rounded-sm bg-transparent pr-5 pl-1.5 text-small font-semibold text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                >
                                    {monthNames.map((month, index) => (
                                        <option key={month} value={index}>
                                            {month}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2 text-text-muted"
                                    strokeWidth={1.75}
                                />
                            </div>
                            <div className="relative">
                                <select
                                    value={viewYear}
                                    aria-label="Tahun"
                                    onChange={(event) =>
                                        setViewYear(Number(event.target.value))
                                    }
                                    className="h-8 appearance-none rounded-sm bg-transparent pr-5 pl-1.5 text-small font-semibold text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                >
                                    {years.map((year) => (
                                        <option key={year} value={year}>
                                            {year}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2 text-text-muted"
                                    strokeWidth={1.75}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-0.5">
                            <button
                                type="button"
                                aria-label="Bulan sebelumnya"
                                onClick={() => moveMonth(-1)}
                                className="inline-flex size-7 items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            >
                                <ChevronLeft
                                    aria-hidden="true"
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                            </button>
                            <button
                                type="button"
                                aria-label="Bulan berikutnya"
                                onClick={() => moveMonth(1)}
                                className="inline-flex size-7 items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            >
                                <ChevronRight
                                    aria-hidden="true"
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                            </button>
                        </div>
                    </div>

                    <div className="mt-3 grid grid-cols-7 gap-y-1">
                        {weekdayNames.map((weekday) => (
                            <span
                                key={weekday}
                                className="flex h-6 items-center justify-center text-caption text-text-muted"
                            >
                                {weekday}
                            </span>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-y-1">
                        {cells.map((day, index) => {
                            if (day === null) {
                                return (
                                    <span
                                        key={`empty-${index}`}
                                        aria-hidden="true"
                                        className="size-8"
                                    />
                                );
                            }

                            const dateString = toDateString(
                                viewYear,
                                viewMonth,
                                day,
                            );
                            const isSelected = value === dateString;
                            const isToday = todayString === dateString;
                            const isDisabled = dateString > maxDate;

                            return (
                                <button
                                    key={dateString}
                                    type="button"
                                    disabled={isDisabled}
                                    aria-label={`Pilih tanggal ${formatShortDate(dateString)}`}
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        onChange(dateString);
                                        setOpen(false);
                                    }}
                                    className={cn(
                                        'relative flex size-8 items-center justify-center rounded-sm text-small transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none',
                                        isDisabled
                                            ? 'cursor-not-allowed text-text-muted opacity-40'
                                            : 'text-text-secondary hover:bg-surface-raised hover:text-text-primary',
                                        isSelected &&
                                            'font-semibold text-text-primary',
                                        isToday &&
                                            !isSelected &&
                                            'text-text-primary',
                                    )}
                                >
                                    {day}
                                    {isSelected && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute bottom-1 size-1 rounded-pill bg-base-turquoise"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {value && (
                        <button
                            type="button"
                            onClick={() => {
                                onChange(null);
                                setOpen(false);
                            }}
                            className="mt-2 border-t border-border-default pt-2 text-caption text-text-secondary transition-colors hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                        >
                            Hapus tenggat
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
