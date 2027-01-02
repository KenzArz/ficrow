export type ServiceErrorCode =
    | 'NOT_FOUND'
    | 'FORBIDDEN'
    | 'CONFLICT'
    | 'VALIDATION_FAILED'
    | 'INVALID_INPUT';

export type ServiceError = {
    code: ServiceErrorCode;
    message: string;
    details?: Record<string, string>;
};

export type ServiceResult<T> =
    | {
          success: true;
          data: T;
      }
    | {
          success: false;
          error: ServiceError;
      };
