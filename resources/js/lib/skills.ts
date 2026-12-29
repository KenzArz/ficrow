type VisibleSkillCountOptions = {
    widths: number[];
    availableWidth: number;
    gap?: number;
    getPlusWidth: (hiddenCount: number) => number;
};

export function getVisibleSkillCount({
    widths,
    availableWidth,
    gap = 8,
    getPlusWidth,
}: VisibleSkillCountOptions): number {
    let count = widths.length;

    while (count > 0) {
        const hiddenCount = widths.length - count;
        const skillsWidth = widths
            .slice(0, count)
            .reduce((total, width) => total + width, 0);
        const gapsWidth = gap * Math.max(0, count - 1);
        const plusWidth = hiddenCount > 0 ? gap + getPlusWidth(hiddenCount) : 0;

        if (skillsWidth + gapsWidth + plusWidth <= availableWidth) {
            return count;
        }

        count -= 1;
    }

    return 0;
}
