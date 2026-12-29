import { describe, expect, it } from 'vitest';
import {
    getBriefs,
    getCandidates,
    getContracts,
    getOffers,
    getProjects,
    getUsers,
    updateBrief,
} from './dataService';

describe('dataService', () => {
    it('loads users for both roles', async () => {
        const users = await getUsers();

        expect(users.some((user) => user.role === 'Klien')).toBe(true);
        expect(users.some((user) => user.role === 'Freelancer')).toBe(true);
        expect(users.every((user) => user.fullName.length > 0)).toBe(true);
    });

    it('provides every project status and at least eight projects', async () => {
        const projects = await getProjects();
        const statuses = new Set(projects.map((project) => project.status));

        expect(projects.length).toBeGreaterThanOrEqual(8);
        expect(statuses).toEqual(
            new Set([
                'Berjalan',
                'Negosiasi',
                'Menunggu DP',
                'Menunggu Pelunasan',
                'Menunggu Review',
                'Revisi',
                'Selesai',
            ]),
        );
    });

    it('provides offer and contract states', async () => {
        const offers = await getOffers();
        const contracts = await getContracts();

        expect(new Set(offers.map((offer) => offer.status))).toEqual(
            new Set(['Menunggu', 'Ditolak', 'Diterima']),
        );
        expect(
            contracts.some(
                (contract) =>
                    contract.status === 'menunggu' &&
                    !contract.clientApproved &&
                    !contract.freelancerApproved,
            ),
        ).toBe(true);
        expect(
            contracts.some(
                (contract) =>
                    contract.status === 'menunggu' &&
                    contract.clientApproved !== contract.freelancerApproved,
            ),
        ).toBe(true);
        expect(
            contracts.some((contract) => contract.status === 'disepakati'),
        ).toBe(true);
    });

    it('provides partial and complete briefs and candidate states', async () => {
        const briefs = await getBriefs();
        const complete = briefs.find(
            (brief) =>
                brief.draft.summary &&
                brief.draft.scope &&
                brief.draft.audience &&
                brief.draft.estimate &&
                brief.draft.deliverables &&
                brief.draft.assets,
        );
        const partial = briefs.find(
            (brief) =>
                brief.draft.summary &&
                brief.draft.scope &&
                !brief.draft.audience &&
                !brief.draft.estimate,
        );

        expect(complete).toBeDefined();
        expect(partial).toBeDefined();

        const filledBrief = await getCandidates(complete!.id);
        const emptyBrief = await getCandidates(partial!.id);

        expect(filledBrief.length).toBeGreaterThan(0);
        expect(emptyBrief).toEqual([]);
    });

    it('updates a brief in memory', async () => {
        const briefs = await getBriefs();
        const brief = briefs.find((item) => !item.draft.audience)!;

        const updated = await updateBrief(brief.id, {
            draft: { audience: 'Pemilik restoran dan pelanggan lokal.' },
        });

        expect(updated?.draft.audience).toBe(
            'Pemilik restoran dan pelanggan lokal.',
        );
        expect(
            (await getBriefs()).find((item) => item.id === brief.id)?.draft
                .audience,
        ).toBe('Pemilik restoran dan pelanggan lokal.');
    });
});
