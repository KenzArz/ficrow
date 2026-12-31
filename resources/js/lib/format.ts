const currencyFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
});

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
});

const dayMonthFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Jakarta',
});

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
});

const compactNumberFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
});

const fileSizeFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
});

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
});

export function formatCurrency(amount: number): string {
    return `Rp${currencyFormatter.format(amount)}`;
}

export function formatDate(date: string): string {
    return dateFormatter.format(new Date(date));
}

export function formatShortDate(date: string): string {
    return shortDateFormatter.format(new Date(date));
}

export function formatDayMonth(date: string): string {
    return dayMonthFormatter.format(new Date(date));
}

export function formatDateTime(date: string): string {
    const parsed = new Date(date);

    return `${shortDateFormatter.format(parsed)} · ${timeFormatter.format(parsed)}`;
}

export function formatCompactCurrency(amount: number): string {
    const absolute = Math.abs(amount);

    if (absolute >= 1_000_000_000) {
        return `Rp${compactNumberFormatter.format(amount / 1_000_000_000)} M`;
    }

    if (absolute >= 1_000_000) {
        return `Rp${compactNumberFormatter.format(amount / 1_000_000)} jt`;
    }

    if (absolute >= 1_000) {
        return `Rp${compactNumberFormatter.format(amount / 1_000)} rb`;
    }

    return formatCurrency(amount);
}

export function formatDurationDays(days: number): string {
    return `${days} Hari`;
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${fileSizeFormatter.format(bytes / 1024)} KB`;
    }

    if (bytes < 1024 * 1024 * 1024) {
        return `${fileSizeFormatter.format(bytes / (1024 * 1024))} MB`;
    }

    return `${fileSizeFormatter.format(bytes / (1024 * 1024 * 1024))} GB`;
}

export function formatRelativeTime(
    date: string,
    now: Date = new Date(),
): string {
    const difference = new Date(date).getTime() - now.getTime();
    const seconds = Math.floor(Math.abs(difference) / 1000);

    if (seconds < 60) {
        return difference <= 0 ? 'baru saja' : 'sebentar lagi';
    }

    const units: Array<[number, string]> = [
        [31536000, 'tahun'],
        [2592000, 'bulan'],
        [86400, 'hari'],
        [3600, 'jam'],
        [60, 'menit'],
    ];

    const [unitSeconds, label] =
        units.find(([unitSeconds]) => seconds >= unitSeconds) ??
        units[units.length - 1];
    const value = Math.max(1, Math.floor(seconds / unitSeconds));

    return difference <= 0
        ? `${value} ${label} lalu`
        : `dalam ${value} ${label}`;
}

function toJakartaDateTimestamp(date: Date): number {
    const parts = Object.fromEntries(
        jakartaDateFormatter
            .formatToParts(date)
            .map((part) => [part.type, part.value]),
    );

    return Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
    );
}

export function calculateDaysRemaining(
    deadline: string,
    now: Date = new Date(),
): number {
    const [year, month, day] = deadline.slice(0, 10).split('-').map(Number);
    const deadlineTimestamp = Date.UTC(year, month - 1, day);
    const todayTimestamp = toJakartaDateTimestamp(now);

    return Math.max(
        0,
        Math.ceil((deadlineTimestamp - todayTimestamp) / 86400000),
    );
}

export function formatDaysRemaining(
    deadline: string,
    now: Date = new Date(),
): string {
    return `${calculateDaysRemaining(deadline, now)} Hari lagi`;
}
