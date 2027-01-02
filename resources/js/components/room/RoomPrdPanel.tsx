import { Check, Copy, Download, Eye, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { formatDateTime } from '@/lib/format';
import { roomPrdFilename, roomPrdToMarkdown } from '@/lib/roomPrd';
import type { RoomPrd } from '@/types/models';

type RoomPrdPanelProps = {
    prd: RoomPrd;
};

export function RoomPrdPanel({ prd }: RoomPrdPanelProps) {
    const [copied, setCopied] = useState(false);
    const markdown = roomPrdToMarkdown(prd);
    const filename = roomPrdFilename(prd);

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
                <span className="inline-flex items-center gap-1.5 text-small text-text-secondary">
                    <Sparkles
                        aria-hidden="true"
                        className="size-4 text-base-turquoise"
                        strokeWidth={1.75}
                    />
                    Dikelola AI
                </span>
                <div className="flex items-center gap-1">
                    <IconButton
                        aria-label="Unduh PRD (.md)"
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
                        aria-label={copied ? 'PRD disalin' : 'Salin PRD'}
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
                    {prd.category}
                </span>
                <h2 className="font-heading text-h4 font-semibold text-text-primary">
                    {prd.title}
                </h2>
                <span className="text-caption text-text-muted">
                    Diperbarui {formatDateTime(prd.updatedAt)}
                </span>
            </div>

            <div className="flex flex-col gap-4">
                {prd.sections.map((section) => (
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
