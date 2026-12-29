import { router } from '@inertiajs/react';
import {
    ChevronRight,
    CircleDollarSign,
    Clock,
    LayoutGrid,
    Send,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import {
    formatCurrency,
    formatDurationDays,
    formatRelativeTime,
} from '@/lib/format';
import { assistant } from '@/routes';
import type { AppUser, Offer } from '@/types/models';

type FreelancerOfferCardProps = {
    offer: Offer;
    client: AppUser;
    disabled?: boolean;
    onAccept: () => void;
    onReject: () => void;
};

export function FreelancerOfferCard({
    offer,
    client,
    disabled = false,
    onAccept,
    onReject,
}: FreelancerOfferCardProps) {
    return (
        <article className="flex items-start gap-4 rounded-card bg-surface-elevated p-4">
            <Avatar
                src={client.avatarUrl}
                alt=""
                name={client.fullName}
                size="lg"
            />

            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small">
                    <span className="text-text-secondary">
                        From:{' '}
                        <span className="font-medium text-text-primary">
                            {client.fullName}
                        </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-text-secondary">
                        <LayoutGrid aria-hidden="true" className="size-3.5" />
                        {offer.category}
                    </span>
                </div>

                <h3 className="text-body font-medium text-text-primary">
                    {offer.title}
                </h3>

                <p className="line-clamp-2 text-small text-text-secondary">
                    {offer.description}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-secondary">
                    <span className="inline-flex items-center gap-1.5">
                        <CircleDollarSign
                            aria-hidden="true"
                            className="size-4"
                        />
                        {formatCurrency(offer.amount)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <Clock aria-hidden="true" className="size-4" />
                        {formatDurationDays(offer.durationDays)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <Send aria-hidden="true" className="size-4" />
                        Diterima {formatRelativeTime(offer.sentAt)}
                    </span>
                </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={disabled}
                    onClick={onAccept}
                >
                    Terima &amp; Buka Room
                    <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outlineNeutral"
                        size="sm"
                        onClick={() =>
                            router.visit(assistant.url(offer.briefId))
                        }
                    >
                        Lihat Brief
                        <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        onClick={onReject}
                        className="text-semantic-error-base hover:bg-semantic-error-tint hover:text-semantic-error-shade"
                    >
                        Tolak
                    </Button>
                </div>
            </div>
        </article>
    );
}
