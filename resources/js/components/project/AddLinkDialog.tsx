import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { useFocusTrap } from '@/lib/useFocusTrap';

type AddLinkDialogProps = {
    onSubmit: (link: { title: string; url: string }) => void;
    onClose: () => void;
};

export function AddLinkDialog({ onSubmit, onClose }: AddLinkDialogProps) {
    const titleId = useId();
    const urlId = useId();
    const displayTitleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [url, setUrl] = useState('');
    const [displayTitle, setDisplayTitle] = useState('');
    const [urlError, setUrlError] = useState<string | null>(null);

    useFocusTrap(dialogRef, true);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown, true);

        return () => {
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [onClose]);

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        const trimmedUrl = url.trim();

        if (!trimmedUrl) {
            setUrlError('URL wajib diisi.');

            return;
        }

        onSubmit({ title: displayTitle.trim(), url: trimmedUrl });
        onClose();
    }

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-[70] flex items-center justify-center bg-base-charcoal/70 p-6"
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
                aria-labelledby={titleId}
                className="w-full max-w-[440px] overflow-hidden rounded-card border border-border-default bg-surface-elevated"
            >
                <form onSubmit={handleSubmit} noValidate>
                    <div className="px-6 pt-5 pb-4">
                        <h2
                            id={titleId}
                            className="font-heading text-h5 font-semibold text-text-primary"
                        >
                            Tambah tautan
                        </h2>

                        <div className="mt-4 flex flex-col gap-1.5">
                            <label
                                htmlFor={urlId}
                                className="text-small font-medium text-text-primary"
                            >
                                URL{' '}
                                <span
                                    aria-hidden="true"
                                    className="text-semantic-error-shade"
                                >
                                    *
                                </span>
                            </label>
                            <input
                                id={urlId}
                                type="text"
                                value={url}
                                autoFocus
                                required
                                aria-invalid={Boolean(urlError)}
                                aria-label="URL tautan"
                                placeholder="Ketik atau tempel URL"
                                onChange={(event) => {
                                    setUrl(event.target.value);
                                    if (urlError) {
                                        setUrlError(null);
                                    }
                                }}
                                className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            />
                            {urlError && (
                                <p className="text-caption text-semantic-error-shade">
                                    {urlError}
                                </p>
                            )}
                        </div>

                        <div className="mt-4 flex flex-col gap-1.5">
                            <label
                                htmlFor={displayTitleId}
                                className="text-small font-medium text-text-primary"
                            >
                                Judul tampilan
                            </label>
                            <input
                                id={displayTitleId}
                                type="text"
                                value={displayTitle}
                                aria-label="Judul tautan"
                                placeholder="Nama yang ingin ditampilkan untuk tautan ini"
                                onChange={(event) =>
                                    setDisplayTitle(event.target.value)
                                }
                                className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none"
                            />
                            <p className="text-caption text-text-muted">
                                Opsional
                            </p>
                        </div>
                    </div>

                    <footer className="flex items-center justify-end gap-2 border-t border-border-default px-6 py-3.5">
                        <Button
                            variant="outlineNeutral"
                            size="md"
                            className="rounded-sm"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            className="rounded-sm"
                        >
                            Tambah tautan
                        </Button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
