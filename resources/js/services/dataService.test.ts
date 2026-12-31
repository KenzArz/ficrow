import { describe, expect, it } from 'vitest';
import {
    acceptOffer,
    createOffer,
    createTask,
    getBriefs,
    getCandidates,
    getContracts,
    getDeliverablesByProjectId,
    getOffers,
    getPaymentByProjectId,
    getProjectById,
    getProjects,
    getTasksByProjectId,
    getUsers,
    moveTask,
    payProjectFinal,
    toggleTaskChecklistItem,
    updateBrief,
    updateTask,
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
        const completeBriefs = briefs.filter(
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

        expect(completeBriefs.length).toBeGreaterThan(0);
        expect(partial).toBeDefined();

        let filledCandidates = 0;

        for (const brief of completeBriefs) {
            filledCandidates += (await getCandidates(brief.id)).length;
        }

        const emptyBrief = await getCandidates(partial!.id);

        expect(filledCandidates).toBeGreaterThan(0);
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

    it('accepts an offer and returns a room', async () => {
        const offer = await createOffer({
            briefId: '0c9b33ae-2897-4eb9-98d5-293b7af90463',
            clientId: 'd759ad96-e04e-4e74-838d-69a85d32dd61',
            freelancerId: 'ad8f1cdb-2c08-4ac3-9e71-82ed35f99b5f',
            title: 'Website Profil Restoran Nusantara',
            description: 'Pengujian alur penerimaan tawaran.',
            category: 'Web Development',
            amount: 3500000,
            durationDays: 30,
        });

        const accepted = await acceptOffer(offer.id);

        expect(accepted?.offer.status).toBe('Diterima');
        expect(accepted?.room.id).toBeTruthy();
        expect(accepted?.offer.roomId).toBe(accepted?.room.id);
    });

    it('loads kanban tasks and derives project progress', async () => {
        const projectId = 'd53cca87-6540-45bd-ba67-5473fa47de71';
        const project = await getProjectById(projectId);
        const tasks = await getTasksByProjectId(projectId);

        expect(project?.progress).toBe(4);
        expect(project?.taskTotal).toBe(7);
        expect(tasks).toHaveLength(7);
        expect(tasks.filter((task) => task.status === 'Done')).toHaveLength(4);

        const unopenedProjectId = '2b67fa85-ad5d-488d-a735-dd87171fb83f';

        expect(await getTasksByProjectId(unopenedProjectId)).toEqual([]);
    });

    it('creates, updates, moves, and checks off a task in memory', async () => {
        const projectId = 'd53cca87-6540-45bd-ba67-5473fa47de71';
        const freelancerId = 'beef7e0b-72c7-46bd-a443-3080c4f66cb0';
        const created = await createTask({
            projectId,
            title: 'Tugas evaluasi tambahan',
            description: 'Memeriksa hasil sebelum serah terima.',
            status: 'Todo',
            priority: 'Sedang',
            dueDate: '2027-01-10',
            labels: ['QA'],
            checklist: [{ text: 'Periksa hasil akhir', done: false }],
            assigneeId: freelancerId,
            actorId: freelancerId,
        });

        expect(created?.code).toBe('KR-08');
        expect(created?.checklist).toHaveLength(1);

        const moved = await moveTask(created!.id, 'In Progress', freelancerId);

        expect(moved?.status).toBe('In Progress');
        expect(moved?.activities.at(-1)?.action).toBe(
            'memindahkan ke In Progress',
        );

        const toggled = await toggleTaskChecklistItem(
            created!.id,
            created!.checklist[0].id,
            true,
        );

        expect(toggled?.checklist[0].done).toBe(true);

        const updated = await updateTask(created!.id, {
            title: 'Judul tugas diperbarui',
            priority: 'Tinggi',
        });

        expect(updated?.title).toBe('Judul tugas diperbarui');
        expect(updated?.priority).toBe('Tinggi');
        expect((await getProjectById(projectId))?.taskTotal).toBe(8);
    });

    it('loads deliverables and payment state and can pay final', async () => {
        const projectId = 'e9a848f9-15ba-48a3-8866-e431a8438515';
        const deliverables = await getDeliverablesByProjectId(projectId);
        const payment = await getPaymentByProjectId(projectId);

        expect(deliverables.some((item) => item.kind === 'preview')).toBe(true);
        expect(deliverables.some((item) => item.kind === 'final')).toBe(true);
        expect(payment?.paidAmount).toBeLessThan(payment!.totalAmount);

        const paid = await payProjectFinal(projectId);

        expect(paid?.paidAmount).toBe(paid?.totalAmount);
    });
});
