import {
    Briefcase,
    Check,
    ExternalLink,
    FileText,
    MessageCircleDashed,
    Sparkles,
    Star,
    ThumbsUp,
} from 'lucide-react';
import { useState } from 'react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getBriefProgress } from '@/lib/brief';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
    createOffer,
    getCandidates,
    selectCandidate,
} from '@/services/dataService';
import type {
    AppUser,
    Brief,
    Candidate,
    CandidateAttachment,
    Freelancer,
} from '@/types/models';

type CandidatePanelProps = {
    brief: Brief;
    candidates: Candidate[];
    freelancersById: Map<string, Freelancer>;
    usersById: Map<string, AppUser>;
    onAskAI: (attachment: CandidateAttachment) => void;
    onCandidatesChange: (candidates: Candidate[]) => void;
    onOpenJobPost: () => void;
};

const DEFAULT_OFFER_DURATION_DAYS = 21;

export function CandidatePanel({
    brief,
    candidates,
    freelancersById,
    usersById,
    onAskAI,
    onCandidatesChange,
    onOpenJobPost,
}: CandidatePanelProps) {
    const [pendingCandidate, setPendingCandidate] = useState<Candidate | null>(
        null,
    );
    const [submitting, setSubmitting] = useState(false);

    function handleAskAI(candidate: Candidate): void {
        const freelancer = freelancersById.get(candidate.freelancerId);
        const user = usersById.get(candidate.freelancerId);

        if (!freelancer || !user) {
            return;
        }

        onAskAI({
            candidateId: candidate.id,
            fullName: user.fullName,
            avatarUrl: user.avatarUrl,
            title: freelancer.title,
            rating: freelancer.rating,
            priceFrom: freelancer.priceFrom,
            bio: freelancer.bio,
        });
    }

    async function handleConfirmOffer(): Promise<void> {
        if (!pendingCandidate || submitting) {
            return;
        }

        const freelancer = freelancersById.get(pendingCandidate.freelancerId);

        if (!freelancer) {
            return;
        }

        setSubmitting(true);
        await selectCandidate(pendingCandidate.id);
        await createOffer({
            briefId: brief.id,
            clientId: brief.clientId,
            freelancerId: pendingCandidate.freelancerId,
            title: brief.title,
            description: freelancer.bio,
            category: brief.category,
            amount: freelancer.priceFrom,
            durationDays: DEFAULT_OFFER_DURATION_DAYS,
        });
        onCandidatesChange(await getCandidates(brief.id));
        setPendingCandidate(null);
        setSubmitting(false);
    }

    const pendingUser = pendingCandidate
        ? usersById.get(pendingCandidate.freelancerId)
        : undefined;
    const isBriefComplete = getBriefProgress(brief) === 7;

    return (
        <>
            <div className="flex min-h-full flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
                    <p className="text-small text-text-secondary">
                        Belum menemukan freelancer yang cocok?
                    </p>
                    <Button
                        variant="outlineNeutral"
                        size="sm"
                        disabled={!isBriefComplete}
                        onClick={onOpenJobPost}
                    >
                        <Briefcase
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Buka Lowongan
                    </Button>
                </div>
                {!isBriefComplete && (
                    <p className="px-6 pt-2 text-caption text-text-muted">
                        Lengkapi brief hingga 7/7 untuk membuka lowongan.
                    </p>
                )}

                {candidates.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center px-8 py-10 text-center">
                        <div className="relative">
                            <MessageCircleDashed
                                aria-hidden="true"
                                className="size-12 text-text-muted"
                                strokeWidth={1.5}
                            />
                            <Sparkles
                                aria-hidden="true"
                                className="absolute -top-1 -right-1 size-4 text-text-primary"
                            />
                        </div>
                        <h2 className="mt-4 font-heading text-h4 font-semibold text-text-primary">
                            Belum ada kandidat
                        </h2>
                        <p className="mt-2 max-w-xs text-small text-text-secondary">
                            Ceritakan proyekmu dulu, daftar yang cocok akan
                            muncul otomatis di sini.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4 px-6 py-6">
                        {candidates.map((candidate) => {
                            const freelancer = freelancersById.get(
                                candidate.freelancerId,
                            );
                            const user = usersById.get(candidate.freelancerId);

                            if (!freelancer || !user) {
                                return null;
                            }

                            const selected = candidate.status === 'terpilih';

                            return (
                                <article
                                    key={candidate.id}
                                    className="flex flex-col gap-3 rounded-card bg-surface-elevated p-4"
                                >
                                    <div className="flex items-start gap-3">
                                        <Avatar
                                            src={user.avatarUrl}
                                            alt=""
                                            name={user.fullName}
                                            size="lg"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate text-small font-medium text-text-primary">
                                                {user.fullName}
                                            </h3>
                                            <p className="text-small text-text-secondary">
                                                {freelancer.title}
                                            </p>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1 text-caption text-text-secondary">
                                            <ThumbsUp
                                                aria-hidden="true"
                                                className="size-3.5"
                                                strokeWidth={1.75}
                                            />
                                            {candidate.matchPercentage}% Cocok
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-primary">
                                        <span className="text-text-secondary">
                                            Mulai{' '}
                                            <span className="font-medium text-text-primary">
                                                {formatCurrency(
                                                    freelancer.priceFrom,
                                                )}
                                            </span>
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Star
                                                aria-hidden="true"
                                                className="size-3.5 fill-accent-amber text-accent-amber"
                                            />
                                            {freelancer.rating.toFixed(1)} (
                                            {freelancer.reviewCount} Ulasan)
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <FileText
                                                aria-hidden="true"
                                                className="size-3.5"
                                                strokeWidth={1.75}
                                            />
                                            {freelancer.projectCount} Proyek
                                        </span>
                                    </div>

                                    <SkillPills skills={freelancer.skills} />

                                    <p className="text-small leading-relaxed text-text-secondary">
                                        {candidate.matchReason}
                                    </p>

                                    <div className="mt-1 flex items-center justify-between gap-3">
                                        <button
                                            type="button"
                                            disabled
                                            className="inline-flex cursor-not-allowed items-center gap-2 text-small text-text-secondary opacity-70"
                                        >
                                            Lihat Profil
                                            <ExternalLink
                                                aria-hidden="true"
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                        </button>

                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                disabled={
                                                    selected || submitting
                                                }
                                                className={cn(
                                                    selected &&
                                                        'disabled:opacity-100',
                                                )}
                                                onClick={() =>
                                                    setPendingCandidate(
                                                        candidate,
                                                    )
                                                }
                                            >
                                                {selected ? (
                                                    <>
                                                        Terpilih
                                                        <Check
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                    </>
                                                ) : (
                                                    'Pilih'
                                                )}
                                            </Button>
                                            <Button
                                                variant="outlineNeutral"
                                                size="sm"
                                                onClick={() =>
                                                    handleAskAI(candidate)
                                                }
                                            >
                                                Tanya AI
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={pendingCandidate !== null}
                title="Kirim Tawaran"
                description={
                    pendingUser
                        ? `Kirim tawaran proyek "${brief.title}" kepada ${pendingUser.fullName}?`
                        : undefined
                }
                confirmLabel="Kirim Tawaran"
                onConfirm={() => void handleConfirmOffer()}
                onCancel={() => {
                    if (!submitting) {
                        setPendingCandidate(null);
                    }
                }}
            />
        </>
    );
}
