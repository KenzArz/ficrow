import {
    Check,
    ChevronDown,
    ChevronRight,
    CircleDashed,
    Copy,
    Download,
    Eye,
    ThumbsUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import {
    contractFilename,
    contractToMarkdown,
    getContractPayments,
} from '@/lib/contract';
import { formatCurrency, formatDate } from '@/lib/format';
import { payContractDp, updateContract } from '@/services/dataService';
import type { AppUser, Contract } from '@/types/models';

type ContractPanelProps = {
    contract: Contract | null;
    client: AppUser | null;
    freelancer: AppUser | null;
    currentUser: AppUser;
    onContractChange: (contract: Contract) => void;
};

export function ContractPanel({
    contract,
    client,
    freelancer,
    currentUser,
    onContractChange,
}: ContractPanelProps) {
    const [copied, setCopied] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [payingDp, setPayingDp] = useState(false);
    const [dpPaid, setDpPaid] = useState(Boolean(contract?.dpPaid));

    useEffect(() => {
        setDpPaid(Boolean(contract?.dpPaid));
    }, [contract?.id, contract?.dpPaid]);

    if (!contract || !client || !freelancer) {
        return null;
    }

    const waiting = contract.status === 'menunggu';
    const approvalCount =
        Number(contract.clientApproved) + Number(contract.freelancerApproved);
    const isClient = currentUser.role === 'Klien';
    const currentUserApproved = isClient
        ? contract.clientApproved
        : contract.freelancerApproved;
    const { dpAmount, finalAmount } = getContractPayments(contract.totalAmount);
    const markdown = contractToMarkdown(contract, client, freelancer);
    const filename = contractFilename(contract);
    const statusLabel = waiting
        ? `Menunggu persetujuan (${approvalCount}/2)`
        : dpPaid
          ? 'Disepakati - DP Dibayar'
          : 'Disepakati - Menunggu Pembayaran';

    async function handleApprove(): Promise<void> {
        if (!contract || currentUserApproved || submitting) {
            return;
        }

        setSubmitting(true);
        const updated = await updateContract(
            contract.id,
            isClient ? { clientApproved: true } : { freelancerApproved: true },
        );
        setSubmitting(false);

        if (updated) {
            onContractChange(updated);
        }
    }

    async function handlePayDp(): Promise<void> {
        if (!contract || !isClient || dpPaid || payingDp) {
            return;
        }

        setPayingDp(true);
        const result = await payContractDp(contract.id);
        setPayingDp(false);

        if (result) {
            setDpPaid(true);
            onContractChange(result.contract);
        }
    }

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
        <div className="flex min-h-full flex-col px-6 py-6">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    {waiting ? (
                        <CircleDashed
                            aria-hidden="true"
                            className="size-4 shrink-0 text-semantic-warning-base"
                            strokeWidth={1.75}
                        />
                    ) : (
                        <ThumbsUp
                            aria-hidden="true"
                            className="size-4 shrink-0 text-semantic-success-base"
                            strokeWidth={1.75}
                        />
                    )}
                    <span className="truncate text-small text-text-primary">
                        {statusLabel}
                    </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                        aria-label="Unduh kontrak (.md)"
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
                            copied ? 'Kontrak disalin' : 'Salin kontrak'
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

            <div className="mt-4 flex flex-col gap-1">
                <span className="text-small text-text-secondary">
                    {contract.category}
                </span>
                <h2 className="font-heading text-h4 font-semibold text-text-primary">
                    {contract.title}
                </h2>
            </div>

            <div className="mt-3 flex flex-col gap-0.5 text-small text-text-secondary">
                <span>
                    Pihak Klien:{' '}
                    <span className="font-medium text-text-primary">
                        {client.fullName}
                    </span>
                </span>
                <span>
                    Pihak Freelancer:{' '}
                    <span className="font-medium text-text-primary">
                        {freelancer.fullName}
                    </span>
                </span>
            </div>

            <div className="mt-5 flex flex-col gap-4">
                <section className="flex flex-col gap-1.5">
                    <h3 className="text-small font-medium text-text-primary">
                        1. Skema Pembayaran
                    </h3>
                    <ul className="list-disc space-y-1 pl-5 text-small leading-relaxed text-text-secondary">
                        <li>
                            <span className="font-medium text-text-primary">
                                Total Nilai Proyek:
                            </span>{' '}
                            {formatCurrency(contract.totalAmount)}
                        </li>
                        <li>
                            <span className="font-medium text-text-primary">
                                DP Awal (40%):
                            </span>{' '}
                            {formatCurrency(dpAmount)} (Dibayar sebelum papan
                            Kanban aktif)
                        </li>
                        <li>
                            <span className="font-medium text-text-primary">
                                Pelunasan Akhir (60%):
                            </span>{' '}
                            {formatCurrency(finalAmount)} (Setelah file final
                            disetujui)
                        </li>
                    </ul>
                </section>

                <section className="flex flex-col gap-1.5">
                    <h3 className="text-small font-medium text-text-primary">
                        2. Tenggat Waktu &amp; Milestones
                    </h3>
                    <ul className="list-disc space-y-1 pl-5 text-small leading-relaxed text-text-secondary">
                        <li>
                            <span className="font-medium text-text-primary">
                                Durasi Kerja:
                            </span>{' '}
                            {contract.durationDays} Hari Kalender
                        </li>
                        <li>
                            <span className="font-medium text-text-primary">
                                Target Selesai:
                            </span>{' '}
                            {formatDate(contract.targetDate)}
                        </li>
                    </ul>
                </section>

                <section className="flex flex-col gap-1.5">
                    <h3 className="text-small font-medium text-text-primary">
                        3. Ketentuan Revisi
                    </h3>
                    <ul className="list-disc space-y-1 pl-5 text-small leading-relaxed text-text-secondary">
                        <li>
                            <span className="font-medium text-text-primary">
                                Batas Revisi:
                            </span>{' '}
                            Maksimal {contract.maxRevisions}x revisi minor pada
                            Output Raw.
                        </li>
                        <li>
                            <span className="font-medium text-text-primary">
                                Biaya Revisi Tambahan:
                            </span>{' '}
                            {formatCurrency(contract.additionalRevisionFee)} per
                            revisi (jika &gt; {contract.maxRevisions}x revisi).
                        </li>
                    </ul>
                </section>

                <section className="flex flex-col gap-1.5">
                    <h3 className="text-small font-medium text-text-primary">
                        4. Ketentuan Lain
                    </h3>
                    <p className="text-small leading-relaxed text-text-secondary">
                        {contract.otherTerms}
                    </p>
                </section>
            </div>

            <div className="pointer-events-none sticky bottom-4 z-10 mt-6 flex justify-center">
                {waiting ? (
                    <Button
                        variant="secondary"
                        size="md"
                        disabled={currentUserApproved || submitting}
                        className="pointer-events-auto"
                        onClick={() => void handleApprove()}
                    >
                        Setujui Kontrak
                        <ChevronDown aria-hidden="true" className="size-4" />
                    </Button>
                ) : dpPaid ? (
                    <Button
                        variant="secondary"
                        size="md"
                        disabled
                        className="pointer-events-auto disabled:opacity-100"
                    >
                        <Check aria-hidden="true" className="size-4" />
                        DP Dibayar
                    </Button>
                ) : isClient ? (
                    <Button
                        variant="secondary"
                        size="md"
                        disabled={payingDp}
                        className="pointer-events-auto"
                        onClick={() => void handlePayDp()}
                    >
                        {payingDp ? 'Memproses DP...' : 'Bayar DP (40%)'}
                        <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                ) : (
                    <Button
                        variant="secondary"
                        size="md"
                        disabled
                        className="pointer-events-auto"
                    >
                        Menunggu DP Klien
                    </Button>
                )}
            </div>
        </div>
    );
}
