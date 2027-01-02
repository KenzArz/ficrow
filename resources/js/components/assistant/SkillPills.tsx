import { useEffect, useRef, useState } from 'react';
import { getVisibleSkillCount } from '@/lib/skills';
import { cn } from '@/lib/utils';

const pillClass =
    'inline-flex h-6 shrink-0 items-center rounded-pill bg-surface-raised px-2.5 text-caption whitespace-nowrap text-text-secondary';

type SkillPillsProps = {
    skills: string[];
    className?: string;
    wrap?: boolean;
};

export function SkillPills({
    skills,
    className,
    wrap = false,
}: SkillPillsProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLDivElement>(null);
    const [visibleCount, setVisibleCount] = useState(() =>
        Math.min(skills.length, 3),
    );

    useEffect(() => {
        if (wrap) {
            return;
        }

        const container = containerRef.current;
        const measure = measureRef.current;

        if (!container || !measure) {
            return;
        }

        function update(): void {
            if (!container || !measure) {
                return;
            }

            const widths = Array.from(
                measure.querySelectorAll<HTMLElement>('[data-skill]'),
            ).map((element) => element.getBoundingClientRect().width);
            const plusWidths = new Map<number, number>();

            measure
                .querySelectorAll<HTMLElement>('[data-plus]')
                .forEach((element) => {
                    const count = Number(element.dataset.plus);

                    if (count > 0) {
                        plusWidths.set(
                            count,
                            element.getBoundingClientRect().width,
                        );
                    }
                });

            setVisibleCount(
                getVisibleSkillCount({
                    widths,
                    availableWidth: container.clientWidth,
                    getPlusWidth: (hiddenCount) =>
                        plusWidths.get(hiddenCount) ?? 0,
                }),
            );
        }

        update();

        const observer = new ResizeObserver(update);
        observer.observe(container);

        return () => observer.disconnect();
    }, [skills, wrap]);

    if (skills.length === 0) {
        return null;
    }

    if (wrap) {
        return (
            <div className={cn('flex flex-wrap items-center gap-2', className)}>
                {skills.map((skill) => (
                    <span key={skill} className={pillClass}>
                        {skill}
                    </span>
                ))}
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className={cn(
                'relative flex h-6 w-full flex-nowrap items-center gap-2 overflow-hidden',
                className,
            )}
        >
            <div
                ref={measureRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute top-0 left-0 flex h-6 items-center gap-2 whitespace-nowrap"
            >
                {skills.map((skill, index) => (
                    <span key={skill} data-skill={index} className={pillClass}>
                        {skill}
                    </span>
                ))}
                {skills.map((_, index) => {
                    const hiddenCount = skills.length - index;

                    return hiddenCount > 0 && hiddenCount < skills.length ? (
                        <span
                            key={`plus-${hiddenCount}`}
                            data-plus={hiddenCount}
                            className={pillClass}
                        >
                            +{hiddenCount}
                        </span>
                    ) : null;
                })}
            </div>

            {skills.slice(0, visibleCount).map((skill) => (
                <span key={skill} className={pillClass}>
                    {skill}
                </span>
            ))}
            {visibleCount < skills.length && (
                <span className={pillClass}>
                    +{skills.length - visibleCount}
                </span>
            )}
        </div>
    );
}
