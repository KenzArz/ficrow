import { Head } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProjectCard } from '@/components/dashboard/ProjectCard';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { useAuth } from '@/context/AuthContext';
import MainLayout from '@/layouts/MainLayout';
import {
    filterAndSortProjects,
    projectStatusOrder,
} from '@/lib/projectFilters';
import type { ProjectSort } from '@/lib/projectFilters';
import { getProjects, getUsers } from '@/services/dataService';
import type { AppUser, Project, ProjectStatus } from '@/types/models';

export default function Projects() {
    const { user } = useAuth();
    const [users, setUsers] = useState<AppUser[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(
        null,
    );
    const [selectedStatus, setSelectedStatus] = useState<ProjectStatus | null>(
        null,
    );
    const [sortBy, setSortBy] = useState<ProjectSort>('deadline');

    useEffect(() => {
        if (!user) {
            return;
        }

        let active = true;

        void Promise.all([getUsers(), getProjects()]).then(
            ([userItems, projectItems]) => {
                if (!active) {
                    return;
                }

                setUsers(userItems);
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
    const userProjects = projects.filter((project) =>
        isClient
            ? project.clientId === user.id
            : project.freelancerId === user.id,
    );
    const categories = Array.from(
        new Set(userProjects.map((project) => project.category)),
    ).sort((first, second) => first.localeCompare(second, 'id'));
    const statuses = projectStatusOrder.filter((status) =>
        userProjects.some((project) => project.status === status),
    );
    const visibleProjects = filterAndSortProjects(userProjects, {
        category: selectedCategory,
        status: selectedStatus,
        sortBy,
    });

    return (
        <>
            <Head title="Proyek" />
            <MainLayout>
                <div className="pt-10 pb-16">
                    <h1 className="mb-6 font-heading text-h4 font-semibold text-text-primary">
                        Proyek anda ({visibleProjects.length})
                    </h1>

                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4">
                            <DropdownMenu
                                label={`Filter kategori, ${selectedCategory ?? 'semua'}`}
                                align="start"
                                trigger={
                                    <>
                                        <span>
                                            {selectedCategory ?? 'Kategori'}
                                        </span>
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </>
                                }
                                triggerClassName="h-filter gap-2 rounded-pill border border-base-white/70 px-5 text-body font-medium text-text-primary hover:opacity-100 hover:bg-surface-raised"
                                items={[
                                    {
                                        label: 'Semua Kategori',
                                        onSelect: () =>
                                            setSelectedCategory(null),
                                    },
                                    ...categories.map((category) => ({
                                        label: category,
                                        onSelect: () =>
                                            setSelectedCategory(category),
                                    })),
                                ]}
                            />

                            <DropdownMenu
                                label={`Filter status, ${selectedStatus ?? 'semua'}`}
                                align="start"
                                trigger={
                                    <>
                                        <span>
                                            {selectedStatus ?? 'Status'}
                                        </span>
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </>
                                }
                                triggerClassName="h-filter gap-2 rounded-pill border border-base-white/70 px-5 text-body font-medium text-text-primary hover:opacity-100 hover:bg-surface-raised"
                                items={[
                                    {
                                        label: 'Semua Status',
                                        onSelect: () => setSelectedStatus(null),
                                    },
                                    ...statuses.map((status) => ({
                                        label: status,
                                        onSelect: () =>
                                            setSelectedStatus(status),
                                    })),
                                ]}
                            />
                        </div>

                        <DropdownMenu
                            label={`Urutkan proyek, ${sortBy === 'deadline' ? 'Deadline' : 'Judul'}`}
                            align="end"
                            trigger={
                                <>
                                    <span>
                                        Sort by:{' '}
                                        {sortBy === 'deadline'
                                            ? 'Deadline'
                                            : 'Judul'}
                                    </span>
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="size-4"
                                        strokeWidth={1.75}
                                    />
                                </>
                            }
                            triggerClassName="gap-1.5 rounded-pill text-body font-medium text-text-primary"
                            items={[
                                {
                                    label: 'Deadline',
                                    onSelect: () => setSortBy('deadline'),
                                },
                                {
                                    label: 'Judul',
                                    onSelect: () => setSortBy('title'),
                                },
                            ]}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-x-project-grid-gap gap-y-project-row-gap">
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
                </div>
            </MainLayout>
        </>
    );
}
