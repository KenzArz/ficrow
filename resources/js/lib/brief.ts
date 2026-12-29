import type { Brief, BriefDraft } from '@/types/models';

export type BriefSectionKey = keyof BriefDraft;

export type BriefSectionDefinition = {
    key: BriefSectionKey;
    label: string;
    guidance: string;
    countsTowardProgress: boolean;
};

export const briefSections: BriefSectionDefinition[] = [
    {
        key: 'summary',
        label: 'Ringkasan & Tujuan',
        guidance:
            '2–3 kalimat tentang siapa klien/usahanya dan masalah utama yang ingin diselesaikan.',
        countsTowardProgress: true,
    },
    {
        key: 'scope',
        label: 'Ruang Lingkup & Output Utama',
        guidance:
            'Checklist poin hasil kerja yang harus ada, contoh web: halaman katalog, form kontak, responsif mobile; contoh video: 1 video 60 detik + color grading + subtitle.',
        countsTowardProgress: true,
    },
    {
        key: 'outOfScope',
        label: 'Di Luar Lingkup (opsional)',
        guidance:
            'Apa yang tidak termasuk (mis. belum termasuk hosting berbayar atau pengambilan gambar di lokasi), supaya tidak muncul debat saat negosiasi di chat room.',
        countsTowardProgress: false,
    },
    {
        key: 'audience',
        label: 'Target Audiens & Referensi',
        guidance:
            'Siapa pengguna/penonton akhirnya + tautan contoh referensi gaya atau inspirasi visual bila ada.',
        countsTowardProgress: true,
    },
    {
        key: 'estimate',
        label: 'Estimasi Anggaran, Tenggat & Revisi',
        guidance:
            'Rentang budget, target waktu selesai, dan batas revisi awal (mis. Maks. 2x revisi minor), biar langsung nyambung ke aturan biaya revisi tambahan di papan Kanbanmu.',
        countsTowardProgress: true,
    },
    {
        key: 'deliverables',
        label: 'Format Hasil Akhir & Kriteria Selesai',
        guidance:
            'Wujud file final yang akan diterima klien (mis. source code + tautan staging, file Figma, atau .mp4 1080p) beserta syarat kapan proyek dianggap tuntas—ini nanti jadi acuan saat mengecek kartu Output Raw → Final.',
        countsTowardProgress: true,
    },
    {
        key: 'assets',
        label: 'Aset & Catatan Tambahan (jika relevan)',
        guidance:
            'Aset yang sudah disiapkan klien (logo, data mentah, brand guideline, copywriting) atau kebutuhan teknis tertentu.',
        countsTowardProgress: true,
    },
];

export function getBriefProgress(brief: Brief): number {
    const titleCount = brief.title.trim().length > 0 ? 1 : 0;
    const sectionCount = briefSections.filter(
        (section) =>
            section.countsTowardProgress &&
            Boolean(brief.draft[section.key]?.trim()),
    ).length;

    return titleCount + sectionCount;
}

export function briefToMarkdown(brief: Brief): string {
    const lines = [`# ${brief.title}`, '', `Kategori: ${brief.category}`, ''];

    for (const section of briefSections) {
        lines.push(
            `## ${section.label}`,
            '',
            brief.draft[section.key]?.trim() ?? '',
            '',
        );
    }

    return `${lines.join('\n').trim()}\n`;
}

export function briefFilename(brief: Brief): string {
    const slug = brief.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    return `${slug || 'brief'}.md`;
}
