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

export function splitBriefItems(value: string | null): string[] {
    if (!value?.trim()) {
        return [];
    }

    return value
        .split(/\n|,\s+/)
        .map((item) =>
            item
                .replace(/^(serta|dan)\s+/i, '')
                .replace(/^•\s*/, '')
                .trim(),
        )
        .filter(Boolean)
        .map((item) => item.charAt(0).toUpperCase() + item.slice(1));
}

export type BriefAwalSection = {
    title: string;
    content: string | string[];
};

export function getBriefAwalSections(brief: Brief): BriefAwalSection[] {
    return [
        {
            title: '1. Ringkasan & Tujuan',
            content: brief.draft.summary ?? '-',
        },
        {
            title: '2. Ruang Lingkup & Fitur Utama',
            content: splitBriefItems(brief.draft.scope),
        },
        {
            title: '3. Di Luar Lingkup',
            content: splitBriefItems(brief.draft.outOfScope),
        },
        {
            title: '4. Kriteria Serah Terima (Selesai)',
            content: splitBriefItems(brief.draft.deliverables),
        },
        {
            title: '5. Kebutuhan Aset Klien',
            content: brief.draft.assets ?? '-',
        },
    ];
}

export function briefAwalToMarkdown(brief: Brief): string {
    const lines = [`# ${brief.title}`, '', `Kategori: ${brief.category}`, ''];

    for (const section of getBriefAwalSections(brief)) {
        lines.push(`## ${section.title}`, '');

        if (Array.isArray(section.content)) {
            lines.push(
                ...(section.content.length > 0
                    ? section.content.map((item) => `- ${item}`)
                    : ['-']),
            );
        } else {
            lines.push(section.content);
        }

        lines.push('');
    }

    return `${lines.join('\n').trim()}\n`;
}

export function briefAwalFilename(brief: Brief): string {
    return briefFilename(brief).replace(/\.md$/, '-brief-awal.md');
}
