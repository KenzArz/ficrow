import { describe, expect, it } from 'vitest';
import {
    buildRoomPrdSections,
    roomPrdFilename,
    roomPrdToMarkdown,
} from './roomPrd';
import type { AppUser, Brief, Message, RoomPrd } from '@/types/models';

const brief: Brief = {
    id: 'brief',
    title: 'Website Dokumentasi UMKM',
    clientId: 'client',
    category: 'Web Development',
    draft: {
        summary: 'Ringkasan proyek.',
        scope: 'Halaman beranda, katalog produk',
        outOfScope: 'Hosting berbayar',
        audience: 'Calon pembeli',
        estimate: 'Anggaran Rp2.000.000',
        deliverables: 'Kode sumber, tautan staging',
        assets: 'Logo usaha',
    },
    createdAt: '',
    updatedAt: '',
};

const usersById = new Map<string, AppUser>([
    [
        'client',
        {
            id: 'client',
            fullName: 'Rafi Pratama',
            preferredName: 'Rafi',
            role: 'Klien',
            avatarUrl: '',
        },
    ],
]);

const messages: Message[] = [
    {
        id: 'ai',
        roomId: 'room',
        briefId: null,
        senderType: 'ai',
        senderId: null,
        content: 'Room ini dikelola AI.',
        imageUrl: null,
        createdAt: '2027-01-02T09:00:00+07:00',
    },
    {
        id: 'user',
        roomId: 'room',
        briefId: null,
        senderType: 'user',
        senderId: 'client',
        content: 'Mohon tambahkan halaman testimoni pelanggan.',
        imageUrl: null,
        createdAt: '2027-01-02T10:00:00+07:00',
    },
];

describe('room PRD utilities', () => {
    it('builds PRD sections from the brief and recent discussion', () => {
        const sections = buildRoomPrdSections({
            brief,
            project: null,
            messages,
            usersById,
        });

        expect(sections).toHaveLength(8);
        expect(sections[1]?.content).toEqual([
            'Halaman beranda',
            'Katalog produk',
        ]);
        expect(sections[6]?.content).toBe('Logo usaha');
        expect(sections[7]?.title).toBe('8. Catatan Diskusi Terbaru');
        expect(sections[7]?.content).toEqual([
            'Rafi Pratama: Mohon tambahkan halaman testimoni pelanggan.',
        ]);
    });

    it('renders PRD markdown and filename', () => {
        const sections = buildRoomPrdSections({
            brief,
            project: null,
            messages,
            usersById,
        });
        const prd: RoomPrd = {
            id: 'prd',
            roomId: 'room',
            briefId: 'brief',
            title: 'Website Dokumentasi UMKM',
            category: 'Web Development',
            sections,
            updatedAt: '2027-01-02T10:00:00+07:00',
            updatedBy: 'ai',
        };
        const markdown = roomPrdToMarkdown(prd);

        expect(markdown).toContain('# Website Dokumentasi UMKM');
        expect(markdown).toContain('## 7. Aset & Catatan Tambahan');
        expect(markdown).toContain(
            '- Rafi Pratama: Mohon tambahkan halaman testimoni pelanggan.',
        );
        expect(roomPrdFilename(prd)).toBe('website-dokumentasi-umkm-prd.md');
    });
});
