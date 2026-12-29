import { Star } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CandidateAttachment } from '@/types/models';

type CandidateAttachmentCardProps = {
    attachment: CandidateAttachment;
    className?: string;
};

export function CandidateAttachmentCard({
    attachment,
    className,
}: CandidateAttachmentCardProps) {
    return (
        <div
            className={cn(
                'flex items-start gap-3 rounded-sm bg-surface-elevated p-3',
                className,
            )}
        >
            <Avatar
                src={attachment.avatarUrl}
                alt=""
                name={attachment.fullName}
                size="lg"
            />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span className="truncate text-small font-medium text-text-primary">
                        {attachment.fullName}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-caption text-text-secondary">
                        <Star
                            aria-hidden="true"
                            className="size-3.5 fill-accent-amber text-accent-amber"
                        />
                        {attachment.rating.toFixed(1)}
                    </span>
                    <span className="ml-auto shrink-0 text-caption text-text-secondary">
                        {formatCurrency(attachment.priceFrom)}~
                    </span>
                </div>
                <p className="mt-1 line-clamp-1 text-caption text-text-secondary">
                    {attachment.bio}
                </p>
            </div>
        </div>
    );
}
