import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import {
    avatarImages,
    heroImages,
    projectCoverImage,
} from '@/lib/media';
import { useFocusTrap } from '@/lib/useFocusTrap';

const credits = Array.from(
    new Set([
        ...heroImages.map((image) => image.credit),
        projectCoverImage.credit,
        ...avatarImages.map((image) => image.credit),
    ]),
);

type CreditsDialogProps = {
    open: boolean;
    onClose: () => void;
};

export function CreditsDialog({ open, onClose }: CreditsDialogProps) {
    const dialogRef = useRef<HTMLDivElement>(null);

    useFocusTrap(dialogRef, open);

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-base-charcoal/70 p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="credits-title"
                className="w-full max-w-md rounded-card border border-border-default bg-surface-elevated p-6"
            >
                <div className="flex items-center justify-between gap-4">
                    <h2
                        id="credits-title"
                        className="font-heading text-h5 font-semibold text-text-primary"
                    >
                        Kredit Foto
                    </h2>
                    <IconButton
                        aria-label="Tutup"
                        size="sm"
                        autoFocus
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </div>

                <ul className="mt-4 flex flex-col gap-2 text-small text-text-secondary">
                    {credits.map((credit) => (
                        <li key={credit}>
                            <a
                                href="https://unsplash.com"
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-sm transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                            >
                                {credit}
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
