import { randomUUID } from 'node:crypto';
import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ForbiddenException,
  HttpException,
  ServiceUnavailableException,
  type ExceptionFilter,
} from '@nestjs/common';
import type { ApiFieldError } from '@pulih/contracts';
import type { Request, Response } from 'express';

const messages: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: 'Permintaan tidak valid.' },
  401: { code: 'UNAUTHORIZED', message: 'Autentikasi diperlukan atau tidak valid.' },
  403: { code: 'FORBIDDEN', message: 'Akses tidak diizinkan.' },
  404: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' },
  409: { code: 'CONFLICT', message: 'Permintaan bertentangan dengan data saat ini.' },
  422: { code: 'DOMAIN_INVALID', message: 'Permintaan tidak memenuhi aturan.' },
  429: { code: 'RATE_LIMITED', message: 'Terlalu banyak permintaan.' },
  503: { code: 'SERVICE_UNAVAILABLE', message: 'Layanan sementara tidak tersedia.' },
};

export class ValidationException extends BadRequestException {
  constructor(readonly fields: ApiFieldError[]) { super(); }
}

export class ProfileSetupRequiredException extends ConflictException {}

export class UsernameTakenException extends ConflictException {
  readonly fields: ApiFieldError[] = [
    { field: 'username', message: 'Username sudah dipakai.' },
  ];
}

export class SlotUnavailableException extends ConflictException {}

export class KaryaLevelRequiredException extends ForbiddenException {}

export class CommunityWriteDisabledException extends ServiceUnavailableException {}

export class TooManyRequestsException extends HttpException {
  constructor(readonly retryAfterSeconds?: number) {
    super('Too Many Requests', 429);
  }
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { requestId?: string }>();
    const response = http.getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const safe = exception instanceof ProfileSetupRequiredException
      ? { code: 'PROFILE_SETUP_REQUIRED', message: 'Lengkapi profil untuk melanjutkan.' }
      : exception instanceof UsernameTakenException
        ? { code: 'USERNAME_TAKEN', message: 'Username sudah dipakai.' }
        : exception instanceof SlotUnavailableException
          ? { code: 'SLOT_UNAVAILABLE', message: 'Kuota pekerjaan sudah penuh atau tidak lagi tersedia.' }
          : exception instanceof KaryaLevelRequiredException
            ? { code: 'KARYA_LEVEL_REQUIRED', message: 'Pekerjaan ini belum terbuka untuk tingkat Karyamu.' }
          : exception instanceof CommunityWriteDisabledException
            ? { code: 'COMMUNITY_WRITE_DISABLED', message: 'Fitur tulis Ruang Cerita sedang ditutup sementara.' }
            : messages[status] ?? { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada layanan.' };
    const fields = exception instanceof ValidationException || exception instanceof UsernameTakenException
      ? { fields: exception.fields }
      : {};
    if (
      exception instanceof TooManyRequestsException &&
      typeof exception.retryAfterSeconds === 'number' &&
      exception.retryAfterSeconds > 0
    ) {
      response.setHeader(
        'Retry-After',
        String(Math.ceil(exception.retryAfterSeconds)),
      );
    }
    response.status(status).json({ error: {
      ...safe, requestId: request.requestId ?? randomUUID(),
      ...fields,
    } });
  }
}
