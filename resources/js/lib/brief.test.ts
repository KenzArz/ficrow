import { describe, expect, it } from 'vitest';
import {
    briefAwalToMarkdown,
    briefFilename,
    briefToMarkdown,
    getBriefAwalSections,
    getBriefProgress,
    splitBriefItems,
} from './brief';
import type { Brief } from '@/types/models';

const baseBrief: Brief = {
    id: 'brief',
    title: 'Website Dokumentasi UMKM',
    clientId: 'client',
    category: 'Web Development',
    draft: {
        summary: 'Ringkasan proyek.',
        scope: 'Ruang lingkup proyek.',
        outOfScope: null,
        audience: null,
        estimate: null,
        deliverables: null,
        assets: null,
    },
    createdAt: '',
    updatedAt: '',
};

describe('brief utilities', () => {
    it('counts title and six non-optional sections', () => {
        expect(getBriefProgress(baseBrief)).toBe(3);

        expect(
            getBriefProgress({
                ...baseBrief,
                draft: {
                    summary: 'Ringkasan.',
                    scope: 'Lingkup.',
                    outOfScope: null,
                    audience: 'Audiens.',
                    estimate: 'Anggaran.',
                    deliverables: 'Hasil akhir.',
                    assets: 'Aset.',
                },
            }),
        ).toBe(7);

        expect(
            getBriefProgress({
                ...baseBrief,
                draft: { ...baseBrief.draft, outOfScope: 'Tidak termasuk.' },
            }),
        ).toBe(3);
    });

    it('builds markdown and filename', () => {
        const markdown = briefToMarkdown(baseBrief);

        expect(markdown).toContain('# Website Dokumentasi UMKM');
        expect(markdown).toContain('## Ringkasan & Tujuan');
        expect(markdown).toContain('Ringkasan proyek.');
        expect(briefFilename(baseBrief)).toBe('website-dokumentasi-umkm.md');
    });

    it('builds initial brief sections for room panel', () => {
        const brief = {
            ...baseBrief,
            draft: {
                ...baseBrief.draft,
                scope: 'Halaman beranda, katalog produk, serta form kontak.',
                outOfScope: 'Hosting berbayar, dan pengambilan foto.',
                deliverables: 'Kode sumber, deployment staging.',
            },
        };

        expect(splitBriefItems(brief.draft.scope)).toEqual([
            'Halaman beranda',
            'Katalog produk',
            'Form kontak.',
        ]);
        expect(getBriefAwalSections(brief)).toHaveLength(5);
        expect(briefAwalToMarkdown(brief)).toContain(
            '## 4. Kriteria Serah Terima (Selesai)',
        );
    });
});
