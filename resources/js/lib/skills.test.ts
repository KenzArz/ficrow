import { describe, expect, it } from 'vitest';
import { getVisibleSkillCount } from './skills';

describe('getVisibleSkillCount', () => {
    it('shows all skills when they fit', () => {
        expect(
            getVisibleSkillCount({
                widths: [50, 60, 70],
                availableWidth: 220,
                getPlusWidth: () => 30,
            }),
        ).toBe(3);
    });

    it('reserves space for the plus pill on the same line', () => {
        expect(
            getVisibleSkillCount({
                widths: [50, 60, 70, 80],
                availableWidth: 260,
                getPlusWidth: () => 30,
            }),
        ).toBe(3);

        expect(
            getVisibleSkillCount({
                widths: [50, 60, 70, 80],
                availableWidth: 230,
                getPlusWidth: () => 30,
            }),
        ).toBe(2);
    });
});
