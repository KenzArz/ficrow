import type { JobPost } from '@/types/models';

export type AiToolName =
    | 'update_brief_draft'
    | 'recommend_freelancers'
    | 'send_offer'
    | 'search_open_jobs'
    | 'compare_applicants';

export type AiToolCall = {
    id: string;
    name: AiToolName;
    arguments: Record<string, unknown>;
};

export type AiChatResponse = {
    message: string;
    toolCalls: AiToolCall[];
};

export type AiToolError = {
    code: string;
    message: string;
    details?: Record<string, string>;
};

export type AiToolResponse<T> =
    | {
          success: true;
          data: T;
      }
    | {
          success: false;
          error: AiToolError;
      };

export type BoardRecommendationTone = 'info' | 'warning' | 'success';

export type BoardRecommendationItem = {
    id: string;
    tone: BoardRecommendationTone;
    title: string;
    detail: string;
    taskCode: string | null;
};

export type BoardRecommendation = {
    projectId: string;
    summary: string;
    items: BoardRecommendationItem[];
};

export type JobSearchToolResult = {
    query: string;
    count: number;
    jobs: JobPost[];
};

export type ApplicantComparisonItem = {
    applicationId: string;
    freelancerId: string;
    fullName: string;
    avatarUrl: string;
    title: string;
    rating: number;
    reviewCount: number;
    projectCount: number;
    skills: string[];
    matchingSkills: string[];
    proposedAmount: number;
    message: string;
    createdAt: string;
};

export type ApplicantComparison = {
    jobId: string;
    title: string;
    category: string;
    budget: number;
    summary: string;
    applicants: ApplicantComparisonItem[];
};
