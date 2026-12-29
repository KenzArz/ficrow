import { describe, expect, it } from 'vitest';
import {
    contractFilename,
    contractToMarkdown,
    getContractPayments,
} from './contract';
import type { AppUser, Contract } from '@/types/models';

const client: AppUser = {
    id: 'client',
    fullName: 'Muhammad Rafi',
    preferredName: 'Rafi',
    role: 'Klien',
    avatarUrl: '',
};

const freelancer: AppUser = {
    id: 'freelancer',
    fullName: 'Raika Pratama',
    preferredName: 'Raika',
    role: 'Freelancer',
    avatarUrl: '',
};

const contract: Contract = {
    id: 'contract',
    roomId: 'room',
    projectId: 'project',
    briefId: null,
    title: 'Pembuatan Website Dokumentasi UMKM Kerajinan',
    category: 'Web Development',
    clientId: 'client',
    freelancerId: 'freelancer',
    status: 'menunggu',
    clientApproved: false,
    freelancerApproved: false,
    totalAmount: 2000000,
    durationDays: 21,
    targetDate: '2027-01-18',
    maxRevisions: 2,
    additionalRevisionFee: 150000,
    otherTerms: 'Perubahan ruang lingkup harus disepakati.',
    createdAt: '',
};

describe('contract utilities', () => {
    it('calculates DP 40% and final payment 60%', () => {
        expect(getContractPayments(2000000)).toEqual({
            dpAmount: 800000,
            finalAmount: 1200000,
        });
    });

    it('builds contract markdown with sequential sections', () => {
        const markdown = contractToMarkdown(contract, client, freelancer);

        expect(markdown).toContain('Pihak Klien: Muhammad Rafi');
        expect(markdown).toContain('DP Awal (40%): Rp800.000');
        expect(markdown).toContain('Pelunasan Akhir (60%): Rp1.200.000');
        expect(markdown).toContain('## 4. Ketentuan Lain');
        expect(markdown).not.toContain('## 5.');
        expect(contractFilename(contract)).toBe(
            'pembuatan-website-dokumentasi-umkm-kerajinan.md',
        );
    });
});
