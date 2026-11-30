import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import type { ConsentPurpose } from '@pulih/contracts';

export function assertCurrentConsentVersion(purpose: ConsentPurpose, version: string, config: string | undefined): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(config ?? '');
  } catch {
    throw new ServiceUnavailableException();
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new ServiceUnavailableException();
  const current = (parsed as Record<string, unknown>)[purpose];
  if (typeof current !== 'string' || !current.trim() || current.length > 64) throw new ServiceUnavailableException();
  if (version !== current) throw new UnprocessableEntityException();
}
