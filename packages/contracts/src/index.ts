// Response envelope shared by every endpoint (TDD 6.1).
import type { components } from './generated.js';
export type { components, operations, paths } from './generated.js';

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

export type BootstrapProfileRequest = components['schemas']['BootstrapProfileDto'];
export type UpdateProfileRequest = components['schemas']['UpdateProfileDto'];
export type UserProfile = components['schemas']['ProfileResponseDto'];
export type ConsentPurpose = components['schemas']['RecordConsentDto']['purpose'];
export type RecordConsentRequest = components['schemas']['RecordConsentDto'];
export type ConsentRecord = components['schemas']['ConsentResponseDto'];

export * from './socket.js';
