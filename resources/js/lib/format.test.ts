import { describe, expect, it } from 'vitest';
import {
    calculateDaysRemaining,
    formatCompactCurrency,
    formatCurrency,
    formatDate,
    formatDateTime,
    formatDayMonth,
    formatDaysRemaining,
    formatDurationDays,
    formatFileSize,
    formatRelativeTime,
    formatShortDate,
} from './format';

describe('format utilities', () => {
    it('formats rupiah amounts', () => {
        expect(formatCurrency(2000000)).toBe('Rp2.000.000');
        expect(formatCurrency(500000)).toBe('Rp500.000');
    });

    it('formats dates in Indonesian', () => {
        expect(formatDate('2027-01-18')).toBe('18 Januari 2027');
        expect(formatShortDate('2027-01-12')).toBe('12 Jan 2027');
        expect(formatDayMonth('2027-01-01')).toBe('1 Jan');
        expect(formatDateTime('2026-11-30T15:02:00+07:00')).toBe(
            '30 Nov 2026 · 15.02',
        );
    });

    it('formats compact rupiah amounts', () => {
        expect(formatCompactCurrency(500000)).toBe('Rp500 rb');
        expect(formatCompactCurrency(1500000)).toBe('Rp1,5 jt');
        expect(formatCompactCurrency(2500000000)).toBe('Rp2,5 M');
    });

    it('formats relative time', () => {
        const now = new Date('2026-12-30T10:00:00+07:00');

        expect(formatRelativeTime('2026-12-30T08:00:00+07:00', now)).toBe(
            '2 jam lalu',
        );
        expect(formatRelativeTime('2027-01-02T10:00:00+07:00', now)).toBe(
            'dalam 3 hari',
        );
    });

    it('calculates remaining days and duration', () => {
        const now = new Date('2026-12-30T10:00:00+07:00');

        expect(calculateDaysRemaining('2027-01-13', now)).toBe(14);
        expect(formatDaysRemaining('2027-01-13', now)).toBe('14 Hari lagi');
        expect(formatDurationDays(21)).toBe('21 Hari');
    });

    it('formats attachment file sizes', () => {
        expect(formatFileSize(512)).toBe('512 B');
        expect(formatFileSize(245760)).toBe('240 KB');
        expect(formatFileSize(1258291)).toBe('1,2 MB');
    });
});
