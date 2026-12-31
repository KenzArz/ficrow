import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/format';
import type { PreviewDeliverable } from '@/types/models';

type PreviewCardProps = {
    deliverable: PreviewDeliverable;
    coverImageUrl: string;
    onView: (deliverable: PreviewDeliverable) => void;
};

export function PreviewCard({
    deliverable,
    coverImageUrl,
    onView,
}: PreviewCardProps) {
    return (
        <article className="overflow-hidden rounded-card border border-border-default bg-surface-raised">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-elevated">
                <img
                    src={coverImageUrl}
                    alt=""
                    className="size-full object-cover"
                />
                <span className="absolute top-3 left-3 inline-flex h-8 items-center rounded-sm border border-base-turquoise/40 bg-base-charcoal/70 px-2.5 text-small font-medium text-text-primary">
                    {deliverable.version}
                </span>
            </div>

            <div className="flex flex-col gap-2 p-3.5">
                <StatusBadge
                    tone={
                        deliverable.status === 'Disetujui'
                            ? 'success'
                            : 'warning'
                    }
                    size="sm"
                    className="self-start"
                >
                    {deliverable.status}
                </StatusBadge>

                <h3 className="line-clamp-2 text-small leading-snug font-semibold text-text-primary">
                    {deliverable.title}
                </h3>

                <p className="text-caption text-text-secondary">
                    Diunggah {formatDateTime(deliverable.createdAt)}
                </p>

                <Button
                    variant="outlineNeutral"
                    className="w-full"
                    onClick={() => onView(deliverable)}
                >
                    <Eye
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    Lihat
                </Button>
            </div>
        </article>
    );
}
