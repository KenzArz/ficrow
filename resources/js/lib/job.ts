import type {
    ApplicationStatus,
    Brief,
    JobApplication,
    JobPost,
    JobStatus,
} from '@/types/models';

export const APPLICATION_EXPIRY_HOURS = 36;
export const JOB_CHAT_MESSAGE_MAX_LENGTH = 1000;

const CATEGORY_SKILLS: Record<string, string[]> = {
    'Web Development': ['Next.js', 'Laravel', 'Tailwind CSS', 'TypeScript'],
    'UI/UX Design': ['Figma', 'Design System', 'Prototyping', 'Desain Grafis'],
    'Video Production': [
        'Premiere Pro',
        'After Effects',
        'Color Grading',
        'Motion Graphics',
    ],
    'Data Analysis': ['Data Analysis', 'Spreadsheet', 'SQL'],
    'Content Creation': ['Content Planning', 'Copywriting', 'Desain Grafis'],
};

const CATEGORY_ALIASES: Array<{ keywords: string[]; category: string }> = [
    { keywords: ['desain grafis', 'graphic design'], category: 'UI/UX Design' },
    {
        keywords: ['website', 'web development', 'web'],
        category: 'Web Development',
    },
    { keywords: ['video', 'videografi'], category: 'Video Production' },
    { keywords: ['analisis data', 'data analysis'], category: 'Data Analysis' },
    { keywords: ['konten', 'content'], category: 'Content Creation' },
];

const SEARCH_STOPWORDS = new Set([
    'ada',
    'apa',
    'atau',
    'bisa',
    'buka',
    'butuh',
    'cari',
    'carikan',
    'dan',
    'dengan',
    'di',
    'dong',
    'ingin',
    'job',
    'kerja',
    'lowongan',
    'mau',
    'minimal',
    'pekerjaan',
    'saja',
    'saya',
    'sedang',
    'tolong',
    'terbuka',
    'untuk',
    'yang',
]);

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
});

export function getJakartaDateString(now: Date = new Date()): string {
    return jakartaDateFormatter.format(now);
}

export function isValidDateString(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split('-').map(Number);
    const timestamp = Date.UTC(year, month - 1, day);
    const parsed = new Date(timestamp);

    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
}

export function parseClosesAtInput(value: string): string | null {
    if (!isValidDateString(value)) {
        return null;
    }

    return `${value}T23:59:59+07:00`;
}

export function isClosesAtAfterToday(
    value: string,
    now: Date = new Date(),
): boolean {
    return isValidDateString(value) && value > getJakartaDateString(now);
}

export function addDaysToDateString(date: string, days: number): string {
    const [year, month, day] = date.split('-').map(Number);
    const next = new Date(Date.UTC(year, month - 1, day + days));

    return next.toISOString().slice(0, 10);
}

export function getMatchingSkills(
    jobSkills: string[],
    freelancerSkills: string[],
): string[] {
    const freelancerSkillSet = new Set(
        freelancerSkills.map((skill) => skill.toLowerCase()),
    );

    return jobSkills.filter((skill) =>
        freelancerSkillSet.has(skill.toLowerCase()),
    );
}

function getClosesAtTimestamp(closesAt: string): number {
    if (isValidDateString(closesAt)) {
        return Date.parse(`${closesAt}T23:59:59+07:00`);
    }

    return Date.parse(closesAt);
}

export function getEffectiveJobStatus(
    job: Pick<JobPost, 'status' | 'closesAt'>,
    now: Date = new Date(),
): JobStatus {
    if (job.status !== 'Terbuka') {
        return job.status;
    }

    const closesAtTimestamp = getClosesAtTimestamp(job.closesAt);

    if (
        Number.isFinite(closesAtTimestamp) &&
        now.getTime() > closesAtTimestamp
    ) {
        return 'Ditutup';
    }

    return job.status;
}

export function isApplicationExpired(
    application: Pick<JobApplication, 'status' | 'createdAt'>,
    now: Date = new Date(),
): boolean {
    if (application.status !== 'Terkirim') {
        return false;
    }

    const createdAtTimestamp = Date.parse(application.createdAt);

    if (!Number.isFinite(createdAtTimestamp)) {
        return false;
    }

    return (
        now.getTime() - createdAtTimestamp >
        APPLICATION_EXPIRY_HOURS * 60 * 60 * 1000
    );
}

export function getEffectiveApplicationStatus(
    application: Pick<JobApplication, 'status' | 'createdAt'>,
    now: Date = new Date(),
): ApplicationStatus {
    if (isApplicationExpired(application, now)) {
        return 'Ditolak';
    }

    return application.status;
}

export function getCategorySkills(category: string): string[] {
    const normalized = category.trim().toLowerCase();
    const entry = Object.entries(CATEGORY_SKILLS).find(
        ([key]) => key.toLowerCase() === normalized,
    );

    return entry ? [...entry[1]] : [];
}

export function getJobSnapshot(
    brief: Brief,
): Pick<JobPost, 'title' | 'category' | 'summary' | 'skills'> {
    const category = brief.category.trim() || 'Umum';

    return {
        title: brief.title.trim(),
        category,
        summary: brief.draft.summary?.trim() ?? '',
        skills: getCategorySkills(category),
    };
}

export type JobPostInput = {
    budget: number;
    durationDays: number;
    closesAt: string;
};

export function validateJobPostInput(
    input: Partial<JobPostInput>,
    now: Date = new Date(),
): Record<string, string> {
    const errors: Record<string, string> = {};

    if (!Number.isInteger(input.budget) || (input.budget ?? 0) <= 0) {
        errors.budget = 'Budget harus berupa bilangan bulat lebih dari 0.';
    }

    if (
        !Number.isInteger(input.durationDays) ||
        (input.durationDays ?? 0) <= 0
    ) {
        errors.durationDays =
            'Durasi harus berupa bilangan bulat lebih dari 0.';
    }

    if (
        typeof input.closesAt !== 'string' ||
        !isValidDateString(input.closesAt)
    ) {
        errors.closesAt = 'Batas lamaran harus berupa tanggal yang valid.';
    } else if (!isClosesAtAfterToday(input.closesAt, now)) {
        errors.closesAt = 'Batas lamaran harus setelah hari ini.';
    }

    return errors;
}

export type JobApplicationInput = {
    proposedAmount: number;
    message?: string;
};

export function validateApplicationInput(
    input: Partial<JobApplicationInput>,
): Record<string, string> {
    const errors: Record<string, string> = {};

    if (
        !Number.isInteger(input.proposedAmount) ||
        (input.proposedAmount ?? 0) <= 0
    ) {
        errors.proposedAmount =
            'Harga yang diajukan harus berupa bilangan bulat lebih dari 0.';
    }

    return errors;
}

function getAliasCategories(query: string): string[] {
    const normalized = query.trim().toLowerCase();

    return CATEGORY_ALIASES.filter((alias) =>
        alias.keywords.some((keyword) => normalized.includes(keyword)),
    ).map((alias) => alias.category.toLowerCase());
}

function getSearchTokens(query: string): string[] {
    return query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 2 && !SEARCH_STOPWORDS.has(token));
}

export function matchesJobQuery(job: JobPost, query: string): boolean {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
        return true;
    }

    const tokens = getSearchTokens(normalized);
    const aliases = getAliasCategories(normalized);

    if (tokens.length === 0 && aliases.length === 0) {
        return true;
    }

    if (aliases.includes(job.category.toLowerCase())) {
        return true;
    }

    const haystackWords = [job.title, job.category, job.summary, ...job.skills]
        .join(' ')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);

    return tokens.some((token) =>
        haystackWords.some((word) => word === token || word.startsWith(token)),
    );
}

export type JobSearchOptions = {
    query: string;
    category?: string;
    minBudget?: number;
    now?: Date;
};

export function orderFreelancerAssistantJobs(
    jobs: JobPost[],
    applicationsByJobId: Map<string, JobApplication>,
    viewedJobIds: string[] = [],
): JobPost[] {
    const viewedRank = new Map(
        viewedJobIds.map((jobId, index) => [jobId, index] as const),
    );
    const originalRank = new Map(
        jobs.map((job, index) => [job.id, index] as const),
    );

    return [...jobs].sort((first, second) => {
        const firstApplication = applicationsByJobId.get(first.id);
        const secondApplication = applicationsByJobId.get(second.id);
        const firstAccepted = firstApplication?.status === 'Diterima';
        const secondAccepted = secondApplication?.status === 'Diterima';

        if (firstAccepted !== secondAccepted) {
            return firstAccepted ? -1 : 1;
        }

        const firstViewed =
            viewedRank.get(first.id) ?? Number.POSITIVE_INFINITY;
        const secondViewed =
            viewedRank.get(second.id) ?? Number.POSITIVE_INFINITY;

        if (firstViewed !== secondViewed) {
            return firstViewed - secondViewed;
        }

        const firstApplied = firstApplication?.status === 'Terkirim';
        const secondApplied = secondApplication?.status === 'Terkirim';

        if (firstApplied !== secondApplied) {
            return firstApplied ? -1 : 1;
        }

        return (
            (originalRank.get(first.id) ?? 0) -
            (originalRank.get(second.id) ?? 0)
        );
    });
}

export function filterOpenJobs(
    jobs: JobPost[],
    options: JobSearchOptions,
): JobPost[] {
    const now = options.now ?? new Date();
    const normalizedCategory = options.category?.trim().toLowerCase();
    const aliasCategory = normalizedCategory
        ? getAliasCategories(normalizedCategory)[0]
        : undefined;

    return jobs
        .filter((job) => {
            if (getEffectiveJobStatus(job, now) !== 'Terbuka') {
                return false;
            }

            if (normalizedCategory) {
                const jobCategory = job.category.toLowerCase();

                if (
                    jobCategory !== normalizedCategory &&
                    jobCategory !== aliasCategory
                ) {
                    return false;
                }
            }

            if (
                options.minBudget !== undefined &&
                job.budget < options.minBudget
            ) {
                return false;
            }

            return matchesJobQuery(job, options.query);
        })
        .sort((first, second) => {
            const firstClose = getClosesAtTimestamp(first.closesAt);
            const secondClose = getClosesAtTimestamp(second.closesAt);

            if (
                Number.isFinite(firstClose) &&
                Number.isFinite(secondClose) &&
                firstClose !== secondClose
            ) {
                return firstClose - secondClose;
            }

            return first.title.localeCompare(second.title, 'id');
        });
}
