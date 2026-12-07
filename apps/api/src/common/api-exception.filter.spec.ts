import { ConflictException, type ArgumentsHost } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ApiExceptionFilter, UsernameTakenException } from './api-exception.filter.js';

function createHost(requestId = 'req-123') {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ requestId }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('ApiExceptionFilter', () => {
  it('formats UsernameTakenException as 409 with USERNAME_TAKEN code and username field error', () => {
    const filter = new ApiExceptionFilter();
    const { host, status, json } = createHost('req-username-409');

    filter.catch(new UsernameTakenException(), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'USERNAME_TAKEN',
        message: 'Nama samaran sudah dipakai.',
        requestId: 'req-username-409',
        fields: [{ field: 'username', message: 'Nama samaran sudah dipakai.' }],
      },
    });
  });

  it('keeps generic ConflictException as 409 CONFLICT without fields', () => {
    const filter = new ApiExceptionFilter();
    const { host, status, json } = createHost('req-conflict-409');

    filter.catch(new ConflictException(), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'CONFLICT',
        message: 'Permintaan bertentangan dengan data saat ini.',
        requestId: 'req-conflict-409',
      },
    });
  });
});
