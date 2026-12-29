import { describe, expect, it } from 'vitest';
import {
    recommendFreelancers,
    sendAssistantMessage,
    sendOffer,
    updateBriefDraft,
} from './aiService';
import { getBriefById } from './dataService';

const briefId = '4c8e128f-57b3-450c-9356-f590aadfca77';
const partialBriefId = '0c9b33ae-2897-4eb9-98d5-293b7af90463';
const clientId = 'd759ad96-e04e-4e74-838d-69a85d32dd61';
const freelancerId = 'ad8f1cdb-2c08-4ac3-9e71-82ed35f99b5f';

describe('aiService', () => {
    it('returns mock chat responses from JSON', async () => {
        const response = await sendAssistantMessage({
            briefId,
            message: 'Tolong beri rekomendasi freelancer.',
        });

        expect(response.message).toContain('merekomendasikan freelancer');
        expect(response.toolCalls[0]?.name).toBe('recommend_freelancers');
        expect(response.toolCalls[0]?.arguments.briefId).toBe(briefId);
    });

    it('recommends freelancers only from available data', async () => {
        const result = await recommendFreelancers({ briefId, limit: 2 });

        expect(result.success).toBe(true);

        if (result.success) {
            expect(result.data.freelancers).toHaveLength(2);
            expect(result.data.freelancers[0]?.freelancerId).toBe(
                'beef7e0b-72c7-46bd-a443-3080c4f66cb0',
            );
        }

        const missing = await recommendFreelancers({
            briefId: '00000000-0000-4000-8000-000000000000',
        });

        expect(missing.success).toBe(false);
    });

    it('validates and updates brief draft', async () => {
        const invalid = await updateBriefDraft({
            briefId: partialBriefId,
            draft: { unknown: 'x' } as never,
        });

        expect(invalid.success).toBe(false);

        const updated = await updateBriefDraft({
            briefId: partialBriefId,
            draft: { audience: 'Pemilik restoran dan pelanggan lokal.' },
        });

        expect(updated.success).toBe(true);
        expect((await getBriefById(partialBriefId))?.draft.audience).toBe(
            'Pemilik restoran dan pelanggan lokal.',
        );
    });

    it('requires client approval before sending an offer', async () => {
        const unapproved = await sendOffer({
            briefId,
            clientId,
            freelancerId,
            title: 'Website Dokumentasi UMKM Kerajinan',
            description: 'Pembuatan website dokumentasi.',
            amount: 500000,
            durationDays: 21,
            approvedByClient: false,
        });

        expect(unapproved.success).toBe(false);

        if (!unapproved.success) {
            expect(unapproved.error.code).toBe('APPROVAL_REQUIRED');
        }

        const approved = await sendOffer({
            briefId,
            clientId,
            freelancerId,
            title: 'Website Dokumentasi UMKM Kerajinan',
            description: 'Pembuatan website dokumentasi.',
            amount: 500000,
            durationDays: 21,
            approvedByClient: true,
        });

        expect(approved.success).toBe(true);
    });
});
