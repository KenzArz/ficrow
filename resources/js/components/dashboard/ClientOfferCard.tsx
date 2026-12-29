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
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { StatusTone } from '@/components/ui/StatusBadge';
import {
    formatCurrency,
    formatDurationDays,
    formatRelativeTime,
} from '@/lib/format';
import { assistant } from '@/routes';
import type { AppUser, Offer, OfferStatus } from '@/types/models';

const statusTones: Record<OfferStatus, StatusTone> = {
    Menunggu: 'warning',
    Ditolak: 'error',
    Diterima: 'success',
};

type ClientOfferCardProps = {
    offer: Offer;
    freelancer: AppUser;
};

export function ClientOfferCard({ offer, freelancer }: ClientOfferCardProps) {
    const briefUrl = assistant.url(offer.briefId);
    const rejected = offer.status === 'Ditolak';

    function handleAction(): void {
        router.visit(rejected ? `${briefUrl}?tab=kandidat` : briefUrl);
    }

    return (
        <article className="flex min-h-offer-card items-center gap-4 rounded-card bg-surface-elevated px-3 py-4">
            <Avatar
                src={freelancer.avatarUrl}
                alt=""
                name={freelancer.fullName}
                size="lg"
            />

            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small">
                    <span className="text-text-secondary">
                        To:{' '}
                        <span className="font-medium text-text-primary">
                            {freelancer.fullName}
                        </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-text-secondary">
                        <LayoutGrid aria-hidden="true" className="size-3.5" />
                        {offer.category}
                    </span>
                </div>

                <h3 className="truncate text-body font-medium text-text-primary">
                    {offer.title}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-secondary">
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
                        Dikirim {formatRelativeTime(offer.sentAt)}
                    </span>
                </div>
            </div>

            <div className="flex shrink-0 flex-col items-end justify-between gap-2 self-stretch">
                <StatusBadge tone={statusTones[offer.status]} size="sm">
                    {offer.status}
                </StatusBadge>
                <Button variant="secondary" size="sm" onClick={handleAction}>
                    {rejected ? 'Pilih kandidat lain' : 'Lihat Brief'}
                    <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
            </div>
        </article>
    );
}
