import { formatCurrency, formatDate } from '@/lib/format';
import type { AppUser, Contract } from '@/types/models';

export function getContractPayments(totalAmount: number): {
    dpAmount: number;
    finalAmount: number;
} {
    const dpAmount = Math.round(totalAmount * 0.4);

    return {
        dpAmount,
        finalAmount: totalAmount - dpAmount,
    };
}

export function contractToMarkdown(
    contract: Contract,
    client: AppUser,
    freelancer: AppUser,
): string {
    const { dpAmount, finalAmount } = getContractPayments(contract.totalAmount);

    return [
        `# ${contract.title}`,
        '',
        `Kategori: ${contract.category}`,
        `Pihak Klien: ${client.fullName}`,
        `Pihak Freelancer: ${freelancer.fullName}`,
        '',
        '## 1. Skema Pembayaran',
        `- Total Nilai Proyek: ${formatCurrency(contract.totalAmount)}`,
        `- DP Awal (40%): ${formatCurrency(dpAmount)} (Dibayar sebelum papan Kanban aktif)`,
        `- Pelunasan Akhir (60%): ${formatCurrency(finalAmount)} (Setelah file final disetujui)`,
        '',
        '## 2. Tenggat Waktu & Milestones',
        `- Durasi Kerja: ${contract.durationDays} Hari Kalender`,
        `- Target Selesai: ${formatDate(contract.targetDate)}`,
        '',
        '## 3. Ketentuan Revisi',
        `- Batas Revisi: Maksimal ${contract.maxRevisions}x revisi minor pada Output Raw.`,
        `- Biaya Revisi Tambahan: ${formatCurrency(contract.additionalRevisionFee)} per revisi (jika > ${contract.maxRevisions}x revisi).`,
        '',
        '## 4. Ketentuan Lain',
        contract.otherTerms,
        '',
    ].join('\n');
}

export function contractFilename(contract: Contract): string {
    const slug = contract.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    return `${slug || 'kontrak'}.md`;
}
