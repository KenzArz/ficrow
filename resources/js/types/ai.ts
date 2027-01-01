import type { Brief, Candidate, Message } from '@/types/models';

export type AiToolName =
    | 'update_brief_draft'
    | 'recommend_freelancers'
    | 'send_offer';

export type AiToolCall = {
    id: string;
    name: AiToolName;
    arguments: Record<string, unknown>;
};

export type AiChatResponse = {
    message: string;
    toolCalls: AiToolCall[];
    userMessage?: Message;
    aiMessage?: Message;
    brief?: Brief;
    candidates?: Candidate[];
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
