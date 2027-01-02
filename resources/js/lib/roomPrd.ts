import { splitBriefItems } from '@/lib/brief';
import type {
    AppUser,
    Brief,
    Message,
    Project,
    RoomPrd,
    RoomPrdSection,
} from '@/types/models';

const MAX_NOTE_LENGTH = 160;

function truncateNote(content: string): string {
    const normalized = content.replace(/\s+/g, ' ').trim();

    if (normalized.length <= MAX_NOTE_LENGTH) {
        return normalized;
    }

    return `${normalized.slice(0, MAX_NOTE_LENGTH - 1)}…`;
}

function getDiscussionNotes(
    messages: Message[],
    usersById: Map<string, AppUser>,
): string[] {
    return messages
        .filter(
            (message) =>
                message.senderType === 'user' && message.content.trim() !== '',
        )
        .slice(-4)
        .map((message) => {
            const sender = message.senderId
                ? usersById.get(message.senderId)
                : undefined;

            return `${sender?.fullName ?? 'Pengguna'}: ${truncateNote(message.content)}`;
        });
}

export function buildRoomPrdSections(input: {
    brief: Brief | null;
    project: Project | null;
    messages: Message[];
    usersById: Map<string, AppUser>;
}): RoomPrdSection[] {
    const { brief, project, messages, usersById } = input;
    const sections: RoomPrdSection[] = [];

    if (brief) {
        sections.push(
            {
                title: '1. Ringkasan & Tujuan',
                content: brief.draft.summary?.trim() || '-',
            },
            {
                title: '2. Ruang Lingkup & Output Utama',
                content: splitBriefItems(brief.draft.scope),
            },
            {
                title: '3. Di Luar Lingkup',
                content: splitBriefItems(brief.draft.outOfScope),
            },
            {
                title: '4. Target Audiens & Referensi',
                content: brief.draft.audience?.trim() || '-',
            },
            {
                title: '5. Estimasi Anggaran, Tenggat & Revisi',
                content: brief.draft.estimate?.trim() || '-',
            },
            {
                title: '6. Format Hasil Akhir & Kriteria Selesai',
                content: splitBriefItems(brief.draft.deliverables),
            },
            {
                title: '7. Aset & Catatan Tambahan',
                content: brief.draft.assets?.trim() || '-',
            },
        );
    } else {
        sections.push({
            title: '1. Ringkasan & Tujuan',
            content: project
                ? `Proyek ${project.category} untuk ${project.title}.`
                : 'Belum ada brief klien.',
        });
    }

    const discussionNotes = getDiscussionNotes(messages, usersById);
    sections.push({
        title: `${sections.length + 1}. Catatan Diskusi Terbaru`,
        content:
            discussionNotes.length > 0
                ? discussionNotes
                : ['Belum ada catatan diskusi.'],
    });

    return sections;
}

export function roomPrdToMarkdown(prd: RoomPrd): string {
    const lines = [
        `# ${prd.title}`,
        '',
        `Kategori: ${prd.category}`,
        `Diperbarui: ${prd.updatedAt}`,
        '',
    ];

    for (const section of prd.sections) {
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

export function roomPrdFilename(prd: RoomPrd): string {
    const slug = prd.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    return `${slug || 'prd'}-prd.md`;
}
