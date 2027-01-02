import { router } from '@inertiajs/react';
import { ArrowUpRight, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { heroImages } from '@/lib/media';
import { assistant } from '@/routes';
import type { UserRole } from '@/types/models';

const heroCopy: Record<
    UserRole,
    {
        suggestions: string[];
        placeholder: string;
        inputLabel: string;
    }
> = {
    Klien: {
        suggestions: [
            'Landing page produk',
            'Video promo 30 dtk',
            'Desain feed IG',
        ],
        placeholder: 'Ceritakan proyekmu, mis. web UMKM kopi...',
        inputLabel: 'Ceritakan proyekmu',
    },
    Freelancer: {
        suggestions: [
            'Lowongan desain grafis',
            'Website UMKM',
            'Video branding',
        ],
        placeholder: 'Ceritakan proyek yang kamu cari, mis. desain feed IG...',
        inputLabel: 'Ceritakan proyek yang kamu cari',
    },
};

function getHeroImage(userId: string) {
    const index =
        Array.from(userId).reduce(
            (total, character) => total + character.charCodeAt(0),
            0,
        ) % heroImages.length;

    return heroImages[index];
}

export function DashboardHero({
    userId,
    role = 'Klien',
}: {
    userId: string;
    role?: UserRole;
}) {
    const [prompt, setPrompt] = useState('');
    const hero = getHeroImage(userId);
    const assistantUrl = assistant.url();
    const { suggestions, placeholder, inputLabel } = heroCopy[role];

    function openAssistant(text?: string): void {
        const value = (text ?? prompt).trim();

        router.visit(
            value
                ? `${assistantUrl}?prompt=${encodeURIComponent(value)}`
                : assistantUrl,
        );
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        openAssistant();
    }

    return (
        <section className="relative h-dashboard-hero w-full overflow-hidden rounded-hero bg-surface-elevated">
            <img
                src={hero.url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 size-full object-cover"
            />
            <div className="absolute inset-0 bg-base-charcoal/60" />

            <div className="relative z-10 flex h-full flex-col items-center justify-center px-6">
                <h2 className="text-center font-heading text-h2 font-medium text-text-primary">
                    {role === 'Klien' ? 'Mau bikin' : 'Mau cari'}{' '}
                    <span className="italic">proyek</span>
                    <br />
                    apa hari ini?
                </h2>

                <form
                    onSubmit={handleSubmit}
                    className="mt-6 flex h-12 w-full max-w-hero-input items-center gap-2 rounded-pill bg-surface-inverse pr-1.5 pl-3 focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-page"
                >
                    <IconButton
                        aria-label="Tambah lampiran"
                        size="sm"
                        className="text-text-on-inverse hover:bg-neutral-200"
                    >
                        <Plus aria-hidden="true" className="size-5" />
                    </IconButton>
                    <input
                        type="text"
                        value={prompt}
                        onChange={(event) => setPrompt(event.target.value)}
                        placeholder={placeholder}
                        aria-label={inputLabel}
                        className="min-w-0 flex-1 bg-transparent text-body text-text-on-inverse placeholder:text-text-muted focus:outline-none"
                    />
                    <button
                        type="submit"
                        aria-label="Kirim"
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-base-turquoise text-base-white transition-colors hover:bg-turquoise-400 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-inverse focus-visible:outline-none"
                    >
                        <Sparkles
                            aria-hidden="true"
                            className="size-5"
                            strokeWidth={1.75}
                        />
                    </button>
                </form>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
                    {suggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            onClick={() => openAssistant(suggestion)}
                            className="inline-flex h-10 items-center gap-2 rounded-pill border border-base-white/70 bg-base-charcoal/20 px-4 text-body text-text-primary transition-colors hover:bg-base-charcoal/40 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                        >
                            {suggestion}
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-4"
                            />
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}
