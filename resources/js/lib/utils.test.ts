import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
    it('keeps token font sizes and colors together', () => {
        expect(cn('text-h4', 'text-base-turquoise')).toBe(
            'text-h4 text-base-turquoise',
        );
    });

    it('merges conflicting token utilities', () => {
        expect(cn('text-h4', 'text-h5')).toBe('text-h5');
        expect(cn('rounded-card', 'rounded-pill')).toBe('rounded-pill');
        expect(cn('w-workspace-sidebar', 'w-workspace-panel')).toBe(
            'w-workspace-panel',
        );
    });
});
