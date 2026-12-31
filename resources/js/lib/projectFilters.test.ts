import { describe, expect, it } from 'vitest';
import { filterAndSortProjects } from './projectFilters';
import type { Project } from '@/types/models';

const projects: Project[] = [
    {
        id: '1',
        briefId: null,
        clientId: 'client',
        freelancerId: 'freelancer',
        title: 'Website Restoran',
        category: 'Web Development',
        status: 'Negosiasi',
        deadline: '2027-02-10',
        progress: null,
        taskTotal: null,
        coverImageUrl: '',
        createdAt: '',
        updatedAt: '',
    },
    {
        id: '2',
        briefId: null,
        clientId: 'client',
        freelancerId: 'freelancer',
        title: 'Analisis Data',
        category: 'Data Analysis',
        status: 'Revisi',
        deadline: '2027-01-02',
        progress: 5,
        taskTotal: 7,
        coverImageUrl: '',
        createdAt: '',
        updatedAt: '',
    },
    {
        id: '3',
        briefId: null,
        clientId: 'client',
        freelancerId: 'freelancer',
        title: 'Desain Kemasan',
        category: 'UI/UX Design',
        status: 'Selesai',
        deadline: '2027-01-20',
        progress: 7,
        taskTotal: 7,
        coverImageUrl: '',
        createdAt: '',
        updatedAt: '',
    },
];

describe('filterAndSortProjects', () => {
    it('filters by category and status', () => {
        expect(
            filterAndSortProjects(projects, {
                category: 'Data Analysis',
                status: null,
                sortBy: 'deadline',
            }).map((project) => project.id),
        ).toEqual(['2']);

        expect(
            filterAndSortProjects(projects, {
                category: null,
                status: 'Selesai',
                sortBy: 'deadline',
            }).map((project) => project.id),
        ).toEqual(['3']);
    });

    it('sorts by deadline and title', () => {
        expect(
            filterAndSortProjects(projects, {
                category: null,
                status: null,
                sortBy: 'deadline',
            }).map((project) => project.id),
        ).toEqual(['2', '3', '1']);

        expect(
            filterAndSortProjects(projects, {
                category: null,
                status: null,
                sortBy: 'title',
            }).map((project) => project.id),
        ).toEqual(['2', '3', '1']);
    });
});
