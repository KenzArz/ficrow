import { Head, Link, router } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClientOfferCard } from '@/components/dashboard/ClientOfferCard';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { FreelancerOfferCard } from '@/components/dashboard/FreelancerOfferCard';
import { ProjectCard } from '@/components/dashboard/ProjectCard';
import { useAuth } from '@/context/AuthContext';
import MainLayout from '@/layouts/MainLayout';
import { projects as projectsRoute, room as roomRoute } from '@/routes';
import {
    acceptOffer,
    getOffers,
    getProjects,
    getUsers,
    updateOfferStatus,
} from '@/services/dataService';
import type { AppUser, Offer, Project } from '@/types/models';

export default function Dashboard() {
    const { user } = useAuth();
    const [users, setUsers] = useState<AppUser[]>([]);
    const [offers, setOffers] = useState<Offer[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [pendingOfferId, setPendingOfferId] = useState<string | null>(null);

    useEffect(() => {
        if (!user) {
            return;
        }

        let active = true;

        void Promise.all([getUsers(), getOffers(), getProjects()]).then(
            ([userItems, offerItems, projectItems]) => {
                if (!active) {
                    return;
                }

                setUsers(userItems);
                setOffers(offerItems);
                setProjects(projectItems);
            },
        );

        return () => {
            active = false;
        };
    }, [user]);

    if (!user) {
        return (
            <MainLayout>
                <div />
            </MainLayout>
        );
    }

    const isClient = user.role === 'Klien';
    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const visibleOffers = offers.filter((offer) =>
        isClient
            ? offer.clientId === user.id
            : offer.freelancerId === user.id && offer.status === 'Menunggu',
    );
    const visibleProjects = projects
        .filter(
            (project) =>
                (isClient
                    ? project.clientId === user.id
                    : project.freelancerId === user.id) &&
                project.status !== 'Selesai',
        )
        .slice(0, 3);

    async function handleAcceptOffer(offer: Offer): Promise<void> {
        if (pendingOfferId) {
            return;
        }

        setPendingOfferId(offer.id);
        const result = await acceptOffer(offer.id);
        setPendingOfferId(null);

        if (result) {
            router.visit(roomRoute.url(result.room.id));
        }
    }

    async function handleRejectOffer(offer: Offer): Promise<void> {
        if (pendingOfferId) {
            return;
        }

        setPendingOfferId(offer.id);
        const updated = await updateOfferStatus(offer.id, 'Ditolak');
        setPendingOfferId(null);

        if (updated) {
            setOffers((current) =>
                current.filter((item) => item.id !== offer.id),
            );
        }
    }

    return (
        <>
            <Head title="Dashboard" />
            <MainLayout>
                <div className="pt-8 pb-20">
                    <h1
                        className={
                            isClient
                                ? 'mb-7 font-heading text-h2 font-semibold text-text-primary'
                                : 'mb-10 font-heading text-h2 font-semibold text-text-primary'
                        }
                    >
                        Selamat datang kembali, {user.preferredName}
                    </h1>

                    {isClient && <DashboardHero userId={user.id} />}

                    <section className={isClient ? 'mt-12' : undefined}>
                        <h2 className="mb-8 font-heading text-h2 font-semibold text-text-primary">
                            {isClient
                                ? `Tawaran Terkirim (${visibleOffers.length})`
                                : 'Tawaran Masuk'}
                        </h2>

                        <div className="flex flex-col gap-6">
                            {isClient
                                ? visibleOffers.map((offer) => {
                                      const freelancer = usersById.get(
                                          offer.freelancerId,
                                      );

                                      if (!freelancer) {
                                          return null;
                                      }

                                      return (
                                          <ClientOfferCard
                                              key={offer.id}
                                              offer={offer}
                                              freelancer={freelancer}
                                          />
                                      );
                                  })
                                : visibleOffers.map((offer) => {
                                      const client = usersById.get(
                                          offer.clientId,
                                      );

                                      if (!client) {
                                          return null;
                                      }

                                      return (
                                          <FreelancerOfferCard
                                              key={offer.id}
                                              offer={offer}
                                              client={client}
                                              disabled={
                                                  pendingOfferId === offer.id
                                              }
                                              onAccept={() =>
                                                  void handleAcceptOffer(offer)
                                              }
                                              onReject={() =>
                                                  void handleRejectOffer(offer)
                                              }
                                          />
                                      );
                                  })}
                        </div>
                    </section>

                    <section className="mt-14">
                        <div className="mb-8 flex items-center justify-between gap-4">
                            <h2 className="font-heading text-h2 font-semibold text-text-primary">
                                Proyek Aktif Anda
                            </h2>
                            <Link
                                href={projectsRoute.url()}
                                aria-label="Lihat semua proyek"
                                className="inline-flex size-9 shrink-0 items-center justify-center rounded-pill text-text-primary transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                            >
                                <ChevronRight
                                    aria-hidden="true"
                                    className="size-6"
                                />
                            </Link>
                        </div>

                        <div className="grid grid-cols-3 gap-10">
                            {visibleProjects.map((project) => {
                                const freelancer = usersById.get(
                                    project.freelancerId,
                                );

                                if (!freelancer) {
                                    return null;
                                }

                                return (
                                    <ProjectCard
                                        key={project.id}
                                        project={project}
                                        freelancer={freelancer}
                                    />
                                );
                            })}
                        </div>
                    </section>
                </div>
            </MainLayout>
        </>
    );
}
