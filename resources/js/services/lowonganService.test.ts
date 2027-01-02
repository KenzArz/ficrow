import { describe, expect, it } from 'vitest';
import { getCategorySkills } from '@/lib/job';
import {
    acceptApplication,
    cancelApplication,
    closeJobPost,
    createApplication,
    createFreelancerChat,
    createJobPost,
    createJobRoom,
    getApplications,
    getFreelancerChatById,
    getFreelancerChats,
    getFreelancerJobChatMessages,
    getJobChatMessages,
    getJobPostById,
    getJobPosts,
    getMessages,
    getProjectById,
    getRoomById,
    getRoomPrdByRoomId,
    rejectApplication,
    sendJobChatMessage,
    sendMessage,
} from './dataService';

const now = new Date('2027-01-01T20:00:00+07:00');

const rafi = 'd759ad96-e04e-4e74-838d-69a85d32dd61';
const amanda = '9baabd7e-1f14-4d30-8364-a537f970992b';
const raika = 'beef7e0b-72c7-46bd-a443-3080c4f66cb0';
const abdul = 'ad8f1cdb-2c08-4ac3-9e71-82ed35f99b5f';
const nadia = '610269ad-b07e-4a8c-a199-dd5fc6ffeedb';
const farhan = '4f95df87-5078-4c6a-bd6c-a64c59477b4d';
const sinta = '01c3644c-174d-4754-9a99-d6ad5a0f33a7';

const webJobId = '43c8811b-30fb-472f-8a5c-c00fad2214b6';
const uxJobId = '38b85336-8a33-47fd-96fc-a61d26eecf26';
const batikJobId = 'aecc4142-30a1-49bf-869f-71a71cd05f95';
const closedJobId = '0fe94628-0792-4f41-97a5-19480f3b762d';
const dataJobId = '7765c927-76e9-4731-a0c8-8119321dd442';
const restaurantJobId = '78197140-8a78-4c5e-950e-91f108254d05';

describe('lowongan dataService', () => {
    it('provides a freelancer dummy account with no applications', async () => {
        const applications = await getApplications(
            { actorId: sinta, role: 'Freelancer' },
            now,
        );

        expect(applications.success).toBe(true);
        if (applications.success) {
            expect(applications.data).toEqual([]);
        }
        expect(await getFreelancerChats(sinta)).toEqual([]);
    });

    it('handles direct job chat with access control and validation', async () => {
        const raikaMessages = await getJobChatMessages({
            jobId: webJobId,
            actor: { userId: raika, role: 'Freelancer' },
        });
        expect(raikaMessages.success).toBe(true);
        if (raikaMessages.success) {
            expect(raikaMessages.data).toHaveLength(3);
            expect(
                raikaMessages.data.every(
                    (message) => message.freelancerId === raika,
                ),
            ).toBe(true);
        }

        const clientMessages = await getJobChatMessages({
            jobId: webJobId,
            actor: { userId: rafi, role: 'Klien' },
        });
        expect(clientMessages.success).toBe(true);
        if (clientMessages.success) {
            expect(
                new Set(
                    clientMessages.data.map((message) => message.freelancerId),
                ),
            ).toEqual(new Set([raika, abdul]));
        }

        const forbiddenFreelancer = await getJobChatMessages({
            jobId: webJobId,
            freelancerId: raika,
            actor: { userId: abdul, role: 'Freelancer' },
        });
        expect(forbiddenFreelancer.success).toBe(false);
        if (!forbiddenFreelancer.success) {
            expect(forbiddenFreelancer.error.code).toBe('FORBIDDEN');
        }

        const forbiddenClient = await getJobChatMessages({
            jobId: webJobId,
            actor: { userId: amanda, role: 'Klien' },
        });
        expect(forbiddenClient.success).toBe(false);

        const missing = await getJobChatMessages({
            jobId: '00000000-0000-4000-8000-000000000000',
            actor: { userId: rafi, role: 'Klien' },
        });
        expect(missing.success).toBe(false);
        if (!missing.success) {
            expect(missing.error.code).toBe('NOT_FOUND');
        }

        const invalid = await sendJobChatMessage({
            jobId: webJobId,
            freelancerId: raika,
            senderId: rafi,
            content: '   ',
        });
        expect(invalid.success).toBe(false);
        if (!invalid.success) {
            expect(invalid.error.code).toBe('VALIDATION_FAILED');
            expect(invalid.error.details).toHaveProperty('content');
        }

        const forbiddenSend = await sendJobChatMessage({
            jobId: webJobId,
            freelancerId: raika,
            senderId: amanda,
            content: 'Halo',
        });
        expect(forbiddenSend.success).toBe(false);
        if (!forbiddenSend.success) {
            expect(forbiddenSend.error.code).toBe('FORBIDDEN');
        }

        const sent = await sendJobChatMessage(
            {
                jobId: webJobId,
                freelancerId: raika,
                senderId: raika,
                content: '  Baik, saya tunggu kabarnya.  ',
            },
            now,
        );
        expect(sent.success).toBe(true);
        if (sent.success) {
            expect(sent.data.content).toBe('Baik, saya tunggu kabarnya.');
            expect(sent.data.clientId).toBe(rafi);
            expect(sent.data.freelancerId).toBe(raika);
        }

        const after = await getJobChatMessages({
            jobId: webJobId,
            actor: { userId: raika, role: 'Freelancer' },
        });
        expect(after.success).toBe(true);
        if (after.success) {
            expect(after.data).toHaveLength(4);
        }

        const nadiaChats = await getFreelancerJobChatMessages(nadia);
        expect(nadiaChats.success).toBe(true);
        if (nadiaChats.success) {
            expect(nadiaChats.data).toHaveLength(2);
            expect(
                nadiaChats.data.every(
                    (message) =>
                        message.freelancerId === nadia &&
                        message.jobId === uxJobId,
                ),
            ).toBe(true);
        }

        const sintaChats = await getFreelancerJobChatMessages(sinta);
        expect(sintaChats.success).toBe(true);
        if (sintaChats.success) {
            expect(sintaChats.data).toEqual([]);
        }

        const wrongRoleChats = await getFreelancerJobChatMessages(rafi);
        expect(wrongRoleChats.success).toBe(false);
        if (!wrongRoleChats.success) {
            expect(wrongRoleChats.error.code).toBe('FORBIDDEN');
        }
    });

    it('creates or reuses a project and room only after an application is accepted', async () => {
        const forbiddenClient = await createJobRoom(
            {
                jobId: restaurantJobId,
                freelancerId: abdul,
                actorId: amanda,
                actorRole: 'Klien',
            },
            now,
        );
        expect(forbiddenClient.success).toBe(false);
        if (!forbiddenClient.success) {
            expect(forbiddenClient.error.code).toBe('FORBIDDEN');
        }

        const forbiddenFreelancer = await createJobRoom(
            {
                jobId: restaurantJobId,
                freelancerId: abdul,
                actorId: nadia,
                actorRole: 'Freelancer',
            },
            now,
        );
        expect(forbiddenFreelancer.success).toBe(false);
        if (!forbiddenFreelancer.success) {
            expect(forbiddenFreelancer.error.code).toBe('FORBIDDEN');
        }

        const invalidFreelancer = await createJobRoom(
            {
                jobId: restaurantJobId,
                freelancerId: rafi,
                actorId: rafi,
                actorRole: 'Klien',
            },
            now,
        );
        expect(invalidFreelancer.success).toBe(false);
        if (!invalidFreelancer.success) {
            expect(invalidFreelancer.error.code).toBe('VALIDATION_FAILED');
        }

        const missingJob = await createJobRoom(
            {
                jobId: '00000000-0000-4000-8000-000000000000',
                freelancerId: sinta,
                actorId: amanda,
                actorRole: 'Klien',
            },
            now,
        );
        expect(missingJob.success).toBe(false);
        if (!missingJob.success) {
            expect(missingJob.error.code).toBe('NOT_FOUND');
        }

        const pendingClient = await createJobRoom(
            {
                jobId: uxJobId,
                freelancerId: sinta,
                actorId: amanda,
                actorRole: 'Klien',
            },
            now,
        );
        expect(pendingClient.success).toBe(false);
        if (!pendingClient.success) {
            expect(pendingClient.error.code).toBe('CONFLICT');
        }

        const pendingFreelancer = await createJobRoom(
            {
                jobId: uxJobId,
                freelancerId: sinta,
                actorId: sinta,
                actorRole: 'Freelancer',
            },
            now,
        );
        expect(pendingFreelancer.success).toBe(false);
        if (!pendingFreelancer.success) {
            expect(pendingFreelancer.error.code).toBe('CONFLICT');
        }

        const accepted = await createJobRoom(
            {
                jobId: restaurantJobId,
                freelancerId: abdul,
                actorId: rafi,
                actorRole: 'Klien',
            },
            now,
        );
        expect(accepted.success).toBe(true);

        if (!accepted.success) {
            return;
        }

        expect(accepted.data.project.id).toBe(
            '2b67fa85-ad5d-488d-a735-dd87171fb83f',
        );
        expect(accepted.data.room.id).toBe(
            'ddd5cd36-a6e5-4b2b-aaa3-f827ceff224d',
        );
        expect(accepted.data.room.projectId).toBe(accepted.data.project.id);
        expect(await getProjectById(accepted.data.project.id)).not.toBeNull();
        expect(await getRoomById(accepted.data.room.id)).not.toBeNull();

        const prd = await getRoomPrdByRoomId(accepted.data.room.id, now);
        expect(prd).not.toBeNull();
        if (prd) {
            expect(prd.title).toBe('Web Restoran Nusantara');
            expect(prd.updatedBy).toBe('ai');
            expect(
                prd.sections.some((section) =>
                    section.title.includes('Catatan Diskusi Terbaru'),
                ),
            ).toBe(true);
        }

        const reused = await createJobRoom(
            {
                jobId: restaurantJobId,
                freelancerId: abdul,
                actorId: abdul,
                actorRole: 'Freelancer',
            },
            now,
        );
        expect(reused.success).toBe(true);
        if (reused.success) {
            expect(reused.data.room.id).toBe(accepted.data.room.id);
            expect(reused.data.project.id).toBe(accepted.data.project.id);
        }
    });

    it('provides job posts, applications, and all statuses from dummy data', async () => {
        const jobs = await getJobPosts(undefined, now);
        const applications = await getApplications(
            { actorId: rafi, role: 'Klien' },
            now,
        );

        expect(jobs.length).toBeGreaterThanOrEqual(6);
        expect(new Set(jobs.map((job) => job.status))).toEqual(
            new Set(['Terbuka', 'Ditutup', 'Terisi']),
        );
        expect(jobs.some((job) => job.skills.includes('Desain Grafis'))).toBe(
            true,
        );

        const rafiJobs = await getJobPosts({ clientId: rafi }, now);
        expect(rafiJobs.every((job) => job.clientId === rafi)).toBe(true);

        expect(applications.success).toBe(true);

        if (!applications.success) {
            return;
        }

        const statuses = new Set(applications.data.map((item) => item.status));
        expect(statuses.has('Terkirim')).toBe(true);
        expect(
            applications.data.some(
                (item) =>
                    item.status === 'Diterima' &&
                    item.roomId === 'ddd5cd36-a6e5-4b2b-aaa3-f827ceff224d',
            ),
        ).toBe(true);

        const batikApplications = await getApplications(
            { actorId: rafi, role: 'Klien', jobId: batikJobId },
            now,
        );
        expect(batikApplications.success).toBe(true);

        if (batikApplications.success) {
            expect(
                new Set(batikApplications.data.map((item) => item.status)),
            ).toEqual(new Set(['Terkirim', 'Dibatalkan', 'Ditolak']));
        }
    });

    it('enforces job ownership and application privacy', async () => {
        const owned = await getJobPostById(
            webJobId,
            { userId: rafi, role: 'Klien' },
            now,
        );
        expect(owned.success).toBe(true);

        const forbiddenJob = await getJobPostById(
            webJobId,
            { userId: amanda, role: 'Klien' },
            now,
        );
        expect(forbiddenJob.success).toBe(false);
        if (!forbiddenJob.success) {
            expect(forbiddenJob.error.code).toBe('FORBIDDEN');
        }

        const missingJob = await getJobPostById(
            '00000000-0000-4000-8000-000000000000',
            { userId: rafi, role: 'Klien' },
            now,
        );
        expect(missingJob.success).toBe(false);
        if (!missingJob.success) {
            expect(missingJob.error.code).toBe('NOT_FOUND');
        }

        const freelancerView = await getJobPostById(
            closedJobId,
            { userId: nadia, role: 'Freelancer' },
            now,
        );
        expect(freelancerView.success).toBe(true);

        const otherClient = await getApplications(
            { actorId: amanda, role: 'Klien', jobId: batikJobId },
            now,
        );
        expect(otherClient.success).toBe(false);
        if (!otherClient.success) {
            expect(otherClient.error.code).toBe('FORBIDDEN');
        }

        const nadiaApplications = await getApplications(
            { actorId: nadia, role: 'Freelancer', jobId: batikJobId },
            now,
        );
        expect(nadiaApplications.success).toBe(true);
        if (nadiaApplications.success) {
            expect(nadiaApplications.data).toHaveLength(1);
            expect(nadiaApplications.data[0]?.freelancerId).toBe(nadia);
        }

        const raikaApplications = await getApplications(
            { actorId: raika, role: 'Freelancer', jobId: batikJobId },
            now,
        );
        expect(raikaApplications.success).toBe(true);
        if (raikaApplications.success) {
            expect(raikaApplications.data).toHaveLength(1);
            expect(raikaApplications.data[0]?.status).toBe('Dibatalkan');
        }

        const emptyJobApplications = await getApplications(
            { actorId: amanda, role: 'Klien', jobId: uxJobId },
            now,
        );
        expect(emptyJobApplications.success).toBe(true);
        if (emptyJobApplications.success) {
            expect(emptyJobApplications.data).toEqual([]);
        }

        const missingJobApplications = await getApplications(
            {
                actorId: rafi,
                role: 'Klien',
                jobId: '00000000-0000-4000-8000-000000000000',
            },
            now,
        );
        expect(missingJobApplications.success).toBe(false);
        if (!missingJobApplications.success) {
            expect(missingJobApplications.error.code).toBe('NOT_FOUND');
        }
    });

    it('snapshots a complete brief when creating a lowongan and closes it', async () => {
        const created = await createJobPost(
            {
                briefId: '20f14535-cf2c-491a-a2d8-fbced1e839e5',
                clientId: amanda,
                budget: 1750000,
                durationDays: 14,
                closesAt: '2027-01-30',
            },
            now,
        );
        expect(created.success).toBe(true);

        if (!created.success) {
            return;
        }

        expect(created.data).toMatchObject({
            briefId: '20f14535-cf2c-491a-a2d8-fbced1e839e5',
            clientId: amanda,
            title: 'Redesain UI/UX Portfolio',
            category: 'UI/UX Design',
            budget: 1750000,
            durationDays: 14,
            closesAt: '2027-01-30T23:59:59+07:00',
            status: 'Terbuka',
        });
        expect(created.data.skills).toEqual(getCategorySkills('UI/UX Design'));

        const invalid = await createJobPost(
            {
                briefId: '20f14535-cf2c-491a-a2d8-fbced1e839e5',
                clientId: amanda,
                budget: 0,
                durationDays: 0,
                closesAt: '2027-01-01',
            },
            now,
        );
        expect(invalid.success).toBe(false);
        if (!invalid.success) {
            expect(invalid.error.code).toBe('VALIDATION_FAILED');
            expect(invalid.error.details).toHaveProperty('budget');
            expect(invalid.error.details).toHaveProperty('durationDays');
            expect(invalid.error.details).toHaveProperty('closesAt');
        }

        const incomplete = await createJobPost(
            {
                briefId: '0c9b33ae-2897-4eb9-98d5-293b7af90463',
                clientId: rafi,
                budget: 1750000,
                durationDays: 14,
                closesAt: '2027-01-30',
            },
            now,
        );
        expect(incomplete.success).toBe(false);
        if (!incomplete.success) {
            expect(incomplete.error.code).toBe('VALIDATION_FAILED');
            expect(incomplete.error.details).toHaveProperty('brief');
        }

        const wrongClient = await createJobPost(
            {
                briefId: '4c8e128f-57b3-450c-9356-f590aadfca77',
                clientId: amanda,
                budget: 1750000,
                durationDays: 14,
                closesAt: '2027-01-30',
            },
            now,
        );
        expect(wrongClient.success).toBe(false);
        if (!wrongClient.success) {
            expect(wrongClient.error.code).toBe('FORBIDDEN');
        }

        const missingBrief = await createJobPost(
            {
                briefId: '00000000-0000-4000-8000-000000000000',
                clientId: amanda,
                budget: 1750000,
                durationDays: 14,
                closesAt: '2027-01-30',
            },
            now,
        );
        expect(missingBrief.success).toBe(false);
        if (!missingBrief.success) {
            expect(missingBrief.error.code).toBe('NOT_FOUND');
        }

        const forbiddenClose = await closeJobPost(created.data.id, rafi, now);
        expect(forbiddenClose.success).toBe(false);
        if (!forbiddenClose.success) {
            expect(forbiddenClose.error.code).toBe('FORBIDDEN');
        }

        const closed = await closeJobPost(created.data.id, amanda, now);
        expect(closed.success).toBe(true);
        if (closed.success) {
            expect(closed.data.status).toBe('Ditutup');
        }

        const closeAgain = await closeJobPost(created.data.id, amanda, now);
        expect(closeAgain.success).toBe(false);
        if (!closeAgain.success) {
            expect(closeAgain.error.code).toBe('CONFLICT');
        }

        const stored = await getJobPostById(
            created.data.id,
            { userId: amanda, role: 'Klien' },
            now,
        );
        expect(stored.success).toBe(true);
        if (stored.success) {
            expect(stored.data.status).toBe('Ditutup');
        }
    });

    it('validates applications and enforces one application per freelancer', async () => {
        const invalid = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: abdul,
                proposedAmount: 0,
                message: '',
            },
            now,
        );
        expect(invalid.success).toBe(false);
        if (!invalid.success) {
            expect(invalid.error.code).toBe('VALIDATION_FAILED');
            expect(invalid.error.details).toHaveProperty('proposedAmount');
            expect(invalid.error.details).not.toHaveProperty('message');
        }

        const wrongRole = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: rafi,
                proposedAmount: 900000,
                message: 'Saya klien.',
            },
            now,
        );
        expect(wrongRole.success).toBe(false);
        if (!wrongRole.success) {
            expect(wrongRole.error.code).toBe('FORBIDDEN');
        }

        const unknownUser = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: '00000000-0000-4000-8000-000000000000',
                proposedAmount: 900000,
                message: 'Saya freelancer.',
            },
            now,
        );
        expect(unknownUser.success).toBe(false);
        if (!unknownUser.success) {
            expect(unknownUser.error.code).toBe('NOT_FOUND');
        }

        const created = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: abdul,
                proposedAmount: 950000,
                message: '  Saya siap menganalisis data penjualan.  ',
            },
            now,
        );
        expect(created.success).toBe(true);
        if (!created.success) {
            return;
        }

        expect(created.data.status).toBe('Terkirim');
        expect(created.data.message).toBe(
            'Saya siap menganalisis data penjualan.',
        );

        const duplicate = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: abdul,
                proposedAmount: 950000,
                message: 'Melamar lagi.',
            },
            now,
        );
        expect(duplicate.success).toBe(false);
        if (!duplicate.success) {
            expect(duplicate.error.code).toBe('CONFLICT');
        }

        const forbiddenCancel = await cancelApplication(
            created.data.id,
            farhan,
            now,
        );
        expect(forbiddenCancel.success).toBe(false);
        if (!forbiddenCancel.success) {
            expect(forbiddenCancel.error.code).toBe('FORBIDDEN');
        }

        const cancelled = await cancelApplication(created.data.id, abdul, now);
        expect(cancelled.success).toBe(true);
        if (cancelled.success) {
            expect(cancelled.data.status).toBe('Dibatalkan');
        }

        const cancelAgain = await cancelApplication(
            created.data.id,
            abdul,
            now,
        );
        expect(cancelAgain.success).toBe(false);
        if (!cancelAgain.success) {
            expect(cancelAgain.error.code).toBe('CONFLICT');
        }

        const reapply = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: abdul,
                proposedAmount: 950000,
                message: 'Mencoba melamar lagi.',
            },
            now,
        );
        expect(reapply.success).toBe(false);
        if (!reapply.success) {
            expect(reapply.error.code).toBe('CONFLICT');
        }

        const secondApplicant = await createApplication(
            {
                jobId: dataJobId,
                freelancerId: nadia,
                proposedAmount: 1000000,
                message: 'Saya bisa membantu visualisasi data.',
            },
            now,
        );
        expect(secondApplicant.success).toBe(true);
        if (!secondApplicant.success) {
            return;
        }

        const forbiddenReject = await rejectApplication(
            secondApplicant.data.id,
            amanda,
            now,
        );
        expect(forbiddenReject.success).toBe(false);
        if (!forbiddenReject.success) {
            expect(forbiddenReject.error.code).toBe('FORBIDDEN');
        }

        const rejected = await rejectApplication(
            secondApplicant.data.id,
            rafi,
            now,
        );
        expect(rejected.success).toBe(true);
        if (rejected.success) {
            expect(rejected.data.status).toBe('Ditolak');
        }

        const rejectAgain = await rejectApplication(
            secondApplicant.data.id,
            rafi,
            now,
        );
        expect(rejectAgain.success).toBe(false);
        if (!rejectAgain.success) {
            expect(rejectAgain.error.code).toBe('CONFLICT');
        }

        const closedJobApplication = await createApplication(
            {
                jobId: closedJobId,
                freelancerId: raika,
                proposedAmount: 900000,
                message: 'Melamar lowongan yang sudah ditutup.',
            },
            now,
        );
        expect(closedJobApplication.success).toBe(false);
        if (!closedJobApplication.success) {
            expect(closedJobApplication.error.code).toBe('CONFLICT');
        }

        const expiredCancel = await cancelApplication(
            '6884d547-972e-4faf-8edd-e54e4ff890c1',
            abdul,
            new Date('2027-01-03T20:00:00+07:00'),
        );
        expect(expiredCancel.success).toBe(false);
        if (!expiredCancel.success) {
            expect(expiredCancel.error.code).toBe('CONFLICT');
        }
    });

    it('accepts an application, links project and room, and rejects the rest', async () => {
        const forbiddenAccept = await acceptApplication(
            '01bff3fc-2d2e-4240-9863-e47c2b9c0ff9',
            amanda,
            now,
        );
        expect(forbiddenAccept.success).toBe(false);
        if (!forbiddenAccept.success) {
            expect(forbiddenAccept.error.code).toBe('FORBIDDEN');
        }

        const accepted = await acceptApplication(
            '01bff3fc-2d2e-4240-9863-e47c2b9c0ff9',
            rafi,
            now,
        );
        expect(accepted.success).toBe(true);
        if (!accepted.success) {
            return;
        }

        expect(accepted.data.application.status).toBe('Diterima');
        expect(accepted.data.application.roomId).toBe(accepted.data.room.id);
        expect(accepted.data.project.briefId).toBe(
            '4c8e128f-57b3-450c-9356-f590aadfca77',
        );
        expect(accepted.data.project.clientId).toBe(rafi);
        expect(accepted.data.project.freelancerId).toBe(abdul);
        expect(accepted.data.project.status).toBe('Berjalan');
        expect(accepted.data.project.deadline).toBe('2027-01-22');
        expect(accepted.data.room.projectId).toBe(accepted.data.project.id);
        expect(await getProjectById(accepted.data.project.id)).not.toBeNull();
        expect(await getRoomById(accepted.data.room.id)).not.toBeNull();

        const acceptedRoomMessages = await getMessages({
            roomId: accepted.data.room.id,
        });
        expect(
            acceptedRoomMessages.some(
                (item) =>
                    item.senderType === 'ai' && item.content.includes('PRD'),
            ),
        ).toBe(true);

        const acceptedRoomPrd = await getRoomPrdByRoomId(
            accepted.data.room.id,
            now,
        );
        expect(acceptedRoomPrd).not.toBeNull();
        expect(
            acceptedRoomPrd?.sections.some((section) =>
                section.title.includes('Ruang Lingkup'),
            ),
        ).toBe(true);

        const createdRoomFromAccepted = await createJobRoom(
            {
                jobId: webJobId,
                freelancerId: abdul,
                actorId: rafi,
                actorRole: 'Klien',
            },
            now,
        );
        expect(createdRoomFromAccepted.success).toBe(true);
        if (createdRoomFromAccepted.success) {
            expect(createdRoomFromAccepted.data.room.id).toBe(
                accepted.data.room.id,
            );
            expect(createdRoomFromAccepted.data.project.id).toBe(
                accepted.data.project.id,
            );
        }

        await sendMessage({
            roomId: accepted.data.room.id,
            senderType: 'user',
            senderId: rafi,
            content: 'Mohon tambahkan halaman testimoni pelanggan.',
        });
        const updatedRoomPrd = await getRoomPrdByRoomId(
            accepted.data.room.id,
            now,
        );
        const notes = updatedRoomPrd?.sections.at(-1)?.content;
        expect(
            Array.isArray(notes) &&
                notes.some((note) => note.includes('testimoni pelanggan')),
        ).toBe(true);

        const job = await getJobPostById(
            webJobId,
            { userId: rafi, role: 'Klien' },
            now,
        );
        expect(job.success).toBe(true);
        if (job.success) {
            expect(job.data.status).toBe('Terisi');
        }

        const applications = await getApplications(
            { actorId: rafi, role: 'Klien', jobId: webJobId },
            now,
        );
        expect(applications.success).toBe(true);
        if (applications.success) {
            const acceptedRows = applications.data.filter(
                (item) => item.status === 'Diterima',
            );
            expect(acceptedRows).toHaveLength(1);
            expect(
                applications.data
                    .filter((item) => item.id !== acceptedRows[0]?.id)
                    .every((item) => item.status === 'Ditolak'),
            ).toBe(true);
        }

        const acceptAnother = await acceptApplication(
            '91b8e15c-d81b-41d3-bcc7-89aa4c2eefb3',
            rafi,
            now,
        );
        expect(acceptAnother.success).toBe(false);
        if (!acceptAnother.success) {
            expect(acceptAnother.error.code).toBe('CONFLICT');
        }

        const applyToFilled = await createApplication(
            {
                jobId: webJobId,
                freelancerId: farhan,
                proposedAmount: 1900000,
                message: 'Masih ingin melamar.',
            },
            now,
        );
        expect(applyToFilled.success).toBe(false);
        if (!applyToFilled.success) {
            expect(applyToFilled.error.code).toBe('CONFLICT');
        }

        const existingLink = await acceptApplication(
            '0668a3d2-096b-4391-9935-e1aa05c1957a',
            rafi,
            now,
        );
        expect(existingLink.success).toBe(true);
        if (existingLink.success) {
            expect(existingLink.data.project.id).toBe(
                'c8a993a9-6f1e-4257-8d16-c291078522c4',
            );
            expect(existingLink.data.room.id).toBe(
                '4965c3b6-c343-4515-a248-321c682b611b',
            );
            expect(existingLink.data.application.roomId).toBe(
                '4965c3b6-c343-4515-a248-321c682b611b',
            );
        }

        const expiredAccept = await acceptApplication(
            '6884d547-972e-4faf-8edd-e54e4ff890c1',
            rafi,
            new Date('2027-01-03T20:00:00+07:00'),
        );
        expect(expiredAccept.success).toBe(false);
        if (!expiredAccept.success) {
            expect(expiredAccept.error.code).toBe('CONFLICT');
        }
    });

    it('persists freelancer chats and chat messages in memory', async () => {
        const raikaChats = await getFreelancerChats(raika);
        const nadiaChats = await getFreelancerChats(nadia);

        expect(raikaChats.map((chat) => chat.id)).toEqual([
            'c60deb33-e9b3-4ce2-b8ad-4c703151f584',
        ]);
        expect(nadiaChats.map((chat) => chat.id)).toEqual([
            'e12bba4b-e900-4fef-b40c-f2fd997a9fae',
        ]);
        expect(
            await getFreelancerChatById(
                'e12bba4b-e900-4fef-b40c-f2fd997a9fae',
                raika,
            ),
        ).toBeNull();

        const chat = await createFreelancerChat({ freelancerId: raika });
        expect(chat.title).toBe('Chat Baru');
        expect((await getFreelancerChats(raika))[0]?.id).toBe(chat.id);
        expect(await getMessages({ chatId: chat.id })).toEqual([]);

        const userMessage = await sendMessage({
            chatId: chat.id,
            senderType: 'user',
            senderId: raika,
            content: 'carikan job desain grafis yang sedang buka',
        });
        expect(userMessage.chatId).toBe(chat.id);

        const updatedChat = await getFreelancerChatById(chat.id, raika);
        expect(updatedChat?.title).toBe(
            'carikan job desain grafis yang sedang buka',
        );
        expect((updatedChat?.updatedAt ?? '') >= chat.updatedAt).toBe(true);

        const aiMessage = await sendMessage({
            chatId: chat.id,
            senderType: 'ai',
            senderId: null,
            content: 'Saya menemukan lowongan desain grafis yang terbuka.',
            jobIds: [uxJobId, batikJobId],
        });
        expect(aiMessage.jobIds).toEqual([uxJobId, batikJobId]);

        const messages = await getMessages({ chatId: chat.id });
        expect(messages).toHaveLength(2);
        expect(messages[0]?.senderType).toBe('user');
        expect(messages[1]?.jobIds).toEqual([uxJobId, batikJobId]);

        const briefMessages = await getMessages({
            briefId: '4c8e128f-57b3-450c-9356-f590aadfca77',
        });
        expect(briefMessages.every((message) => !message.chatId)).toBe(true);
        expect(await getFreelancerChatById(chat.id, nadia)).toBeNull();
    });
});
