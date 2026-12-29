import type { Project, ProjectStatus } from '@/types/models';

export const projectStatusOrder: ProjectStatus[] = [
    'Berjalan',
    'Negosiasi',
    'Menunggu DP',
    'Menunggu Pelunasan',
    'Menunggu Review',
    'Revisi',
    'Selesai',
];

export type ProjectSort = 'deadline' | 'title';

type ProjectFilters = {
    category: string | null;
    status: ProjectStatus | null;
    sortBy: ProjectSort;
};

export function filterAndSortProjects(
    projects: Project[],
    filters: ProjectFilters,
): Project[] {
    return projects
        .filter((project) => {
            if (filters.category && project.category !== filters.category) {
                return false;
            }

            if (filters.status && project.status !== filters.status) {
                return false;
            }

            return true;
        })
        .sort((first, second) => {
            if (filters.sortBy === 'title') {
                return first.title.localeCompare(second.title, 'id');
            }

            return (
                first.deadline.localeCompare(second.deadline) ||
                first.title.localeCompare(second.title, 'id')
            );
        });
}
