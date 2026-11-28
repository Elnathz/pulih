// Response envelope shared by every endpoint (TDD 6.1).
// Types generated from the OpenAPI document will be added next to these.

export interface ApiMeta {
  nextCursor?: string;
}

export interface ApiSuccess<T> {
  data: T;
  meta?: ApiMeta;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    requestId: string;
    fields?: ApiFieldError[];
  };
}

export interface HealthStatus {
  status: 'ok';
}
