import { Check, Copy, Download, Eye } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import {
    briefAwalFilename,
    briefAwalToMarkdown,
    getBriefAwalSections,
} from '@/lib/brief';
import type { Brief, Project, Room } from '@/types/models';

type RoomBriefPanelProps = {
    room: Room;
    project: Project | null;
    brief: Brief | null;
};

export function RoomBriefPanel({ room, project, brief }: RoomBriefPanelProps) {
    const [copied, setCopied] = useState(false);
    const title = brief?.title ?? project?.title ?? room.projectTitle;
    const category = brief?.category ?? project?.category ?? 'Umum';
    const sections = brief ? getBriefAwalSections(brief) : [];
    const markdown = brief
        ? briefAwalToMarkdown(brief)
        : `# ${title}\n\nKategori: ${category}\n`;
    const filename = brief ? briefAwalFilename(brief) : 'brief-awal.md';

    function handleDownload(): void {
        const blob = new Blob([markdown], {
            type: 'text/markdown;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    async function handleCopy(): Promise<void> {
        try {
            await navigator.clipboard.writeText(markdown);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    }

    return (
        <div className="flex flex-col gap-4 px-6 py-6">
            <div className="flex items-center justify-between gap-3">
                <span className="text-small text-text-secondary">
                    Referensi awal
                </span>
                <div className="flex items-center gap-1">
                    <IconButton
                        aria-label="Unduh brief awal (.md)"
                        size="sm"
                        onClick={handleDownload}
                    >
                        <Download
                            aria-hidden="true"
                            className="size-5"
                            strokeWidth={1.75}
                        />
                    </IconButton>
                    <IconButton
                        aria-label={
                            copied ? 'Brief awal disalin' : 'Salin brief awal'
                        }
                        size="sm"
                        onClick={() => void handleCopy()}
                    >
                        {copied ? (
                            <Check aria-hidden="true" className="size-4" />
                        ) : (
                            <Copy aria-hidden="true" className="size-4" />
                        )}
                    </IconButton>
                    <span className="ml-1 inline-flex items-center gap-1.5 text-caption text-text-secondary">
                        <Eye
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Hanya lihat
                    </span>
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <span className="text-small text-text-secondary">
                    {category}
                </span>
                <h2 className="font-heading text-h4 font-semibold text-text-primary">
                    {title}
                </h2>
            </div>

            <div className="flex flex-col gap-4">
                {sections.map((section) => (
                    <section
                        key={section.title}
                        className="flex flex-col gap-1.5"
                    >
                        <h3 className="text-small font-medium text-text-primary">
                            {section.title}
                        </h3>
                        {Array.isArray(section.content) ? (
                            section.content.length > 0 ? (
                                <ul className="list-disc space-y-1 pl-5 text-small leading-relaxed text-text-secondary">
                                    {section.content.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-small text-text-secondary">
                                    -
                                </p>
                            )
                        ) : (
                            <p className="text-small leading-relaxed text-text-secondary">
                                {section.content}
                            </p>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}
