import { Briefcase, Search } from 'lucide-react';
import { AiAvatar } from '@/components/assistant/AiAvatar';
import { Button } from '@/components/ui/Button';

type BriefCompleteOptionsProps = {
    onFindCandidates: () => void;
    onOpenCreateJob: () => void;
};

export function BriefCompleteOptions({
    onFindCandidates,
    onOpenCreateJob,
}: BriefCompleteOptionsProps) {
    return (
        <div className="flex items-start gap-3">
            <AiAvatar />
            <div className="flex max-w-[85%] flex-col gap-3 rounded-card bg-surface-elevated p-4">
                <p className="text-small leading-relaxed text-text-primary">
                    Brief Anda sudah lengkap (7/7). Pilih langkah berikutnya:
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-2 rounded-card border border-border-default bg-surface-raised p-3.5">
                        <h3 className="text-small font-semibold text-text-primary">
                            Cari Kandidat
                        </h3>
                        <p className="text-caption leading-relaxed text-text-secondary">
                            AI merekomendasikan freelancer yang cocok dengan
                            brief. Anda dapat meninjau profil lalu mengirim
                            tawaran langsung.
                        </p>
                        <Button
                            variant="secondary"
                            size="sm"
                            className="mt-auto self-start"
                            onClick={onFindCandidates}
                        >
                            <Search
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            Cari Kandidat
                        </Button>
                    </div>

                    <div className="flex flex-col gap-2 rounded-card border border-border-default bg-surface-raised p-3.5">
                        <h3 className="text-small font-semibold text-text-primary">
                            Buka Lowongan
                        </h3>
                        <p className="text-caption leading-relaxed text-text-secondary">
                            Lowongan ditampilkan di halaman Lowongan agar
                            freelancer dapat mencarinya dan mengirim lamaran ke
                            proyek Anda.
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            className="mt-auto self-start"
                            onClick={onOpenCreateJob}
                        >
                            <Briefcase
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            Buka Lowongan
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
