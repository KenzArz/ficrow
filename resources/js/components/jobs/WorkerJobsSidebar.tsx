import { Link } from '@inertiajs/react';
import { ArrowUpRight, Sparkles, Star } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { Avatar } from '@/components/ui/Avatar';
import { assistant } from '@/routes';
import type { AppUser, Freelancer } from '@/types/models';

type WorkerJobsSidebarProps = {
    user: AppUser;
    freelancer?: Freelancer;
};

export function WorkerJobsSidebar({
    user,
    freelancer,
}: WorkerJobsSidebarProps) {
    return (
        <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-4 rounded-card bg-surface-elevated p-5">
                <h2 className="text-small font-semibold text-text-primary">
                    Profil Freelancer
                </h2>
                <div className="flex items-start gap-3">
                    <Avatar
                        src={user.avatarUrl}
                        alt=""
                        name={user.fullName}
                        size="lg"
                    />
                    <div className="min-w-0">
                        <p className="truncate text-body font-medium text-text-primary">
                            {user.fullName}
                        </p>
                        {freelancer && (
                            <p className="text-small text-text-secondary">
                                {freelancer.title}
                            </p>
                        )}
                        {freelancer && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-secondary">
                                <span className="inline-flex items-center gap-1">
                                    <Star
                                        aria-hidden="true"
                                        className="size-3.5 fill-accent-amber text-accent-amber"
                                    />
                                    {freelancer.rating.toFixed(1)} (
                                    {freelancer.reviewCount} Ulasan)
                                </span>
                                <span>{freelancer.projectCount} Proyek</span>
                            </div>
                        )}
                    </div>
                </div>
                {freelancer && freelancer.skills.length > 0 && (
                    <SkillPills skills={freelancer.skills} />
                )}
            </section>

            <section className="flex flex-col gap-3 rounded-card bg-surface-elevated p-5">
                <div className="flex items-center gap-2">
                    <Sparkles
                        aria-hidden="true"
                        className="size-4 text-base-turquoise"
                        strokeWidth={1.75}
                    />
                    <h2 className="text-small font-semibold text-text-primary">
                        Cari Lowongan dengan AI
                    </h2>
                </div>
                <p className="text-small leading-relaxed text-text-secondary">
                    Ceritakan proyek atau keahlian yang Anda cari. AI akan
                    membantu brainstorming dan menampilkan lowongan yang
                    tersedia.
                </p>
                <Link
                    href={assistant.url()}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-pill bg-base-turquoise px-4 text-small font-medium text-text-on-primary transition-colors hover:bg-turquoise-400 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                >
                    Mulai Brainstorming
                    <ArrowUpRight
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                </Link>
            </section>
        </div>
    );
}
