import { ArrowRight, Lock, Shield } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatDateTime } from '@/lib/format';
import type { FinalDeliverable } from '@/types/models';

type FinalCardProps = {
    deliverable: FinalDeliverable;
    coverImageUrl: string;
    isPaidOff: boolean;
    onPay: () => void;
    onOpen: (deliverable: FinalDeliverable) => void;
};

export function FinalCard({
    deliverable,
    coverImageUrl,
    isPaidOff,
    onPay,
    onOpen,
}: FinalCardProps) {
    if (!isPaidOff) {
        return (
            <article className="flex flex-col rounded-card border border-border-default bg-surface-raised p-3.5">
                <div className="flex items-center gap-1.5 text-caption text-text-secondary">
                    <Lock
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={1.75}
                    />
                    Hasil Akhir
                </div>

                <div className="flex flex-1 flex-col items-center gap-2 px-1 pt-2 text-center">
                    <Shield
                        aria-hidden="true"
                        className="size-14 text-text-secondary"
                        strokeWidth={1.25}
                    />
                    <h3 className="text-small font-semibold text-text-primary">
                        Tinggal satu langkah
                    </h3>
                    <p className="text-caption leading-snug text-text-secondary">
                        Selesaikan pembayaran agar semua file langsung terbuka.
                    </p>
                    <Button
                        variant="secondary"
                        className="mt-1 w-full"
                        onClick={onPay}
                    >
                        Lunasi Sekarang
                        <ArrowRight
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                    </Button>
                </div>
            </article>
        );
    }

    return (
        <article className="overflow-hidden rounded-card border border-border-default bg-surface-raised">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-elevated">
                <img
                    src={coverImageUrl}
                    alt=""
                    className="size-full object-cover"
                />
                <span className="absolute top-3 left-3 inline-flex h-8 items-center rounded-sm border border-base-turquoise/40 bg-base-charcoal/70 px-2.5 text-small font-medium text-text-primary">
                    Final
                </span>
            </div>

            <div className="flex flex-col gap-2 p-3.5">
                <span className="text-caption text-text-secondary">
                    Hasil Akhir
                </span>
                <h3 className="line-clamp-2 text-small leading-snug font-semibold text-text-primary">
                    {deliverable.title}
                </h3>
                <p className="text-caption text-text-secondary">
                    Diunggah {formatDateTime(deliverable.createdAt)}
                </p>
                <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => onOpen(deliverable)}
                >
                    Buka
                    <ArrowRight
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                </Button>
            </div>
        </article>
    );
}
