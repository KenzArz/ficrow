import { describe, expect, it } from 'vitest';
import {
    calculateDaysRemaining,
    formatCurrency,
    formatDate,
    formatDaysRemaining,
    formatDurationDays,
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
});
