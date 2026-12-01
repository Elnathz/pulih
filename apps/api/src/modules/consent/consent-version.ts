import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import type { ConsentPurpose } from '@pulih/contracts';

export const requiredConsentPurposes = ['terms', 'privacy'] as const;
export type RequiredConsentPurpose = typeof requiredConsentPurposes[number];

function readVersionConfig(config: string | undefined): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(config ?? '');
  } catch {
    throw new ServiceUnavailableException();
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new ServiceUnavailableException();
  return parsed as Record<string, unknown>;
}

function asVersion(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 64) throw new ServiceUnavailableException();
  return value;
}

function asDocument(value: unknown): { version: string; documentUrl: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new ServiceUnavailableException();
  const { version, documentUrl } = value as Record<string, unknown>;
  if (typeof documentUrl !== 'string' || documentUrl.length > 2048) throw new ServiceUnavailableException();
  const url = URL.parse(documentUrl);
  if (!url || url.protocol !== 'https:' || url.username || url.password) throw new ServiceUnavailableException();
  return { version: asVersion(version), documentUrl: url.href };
}

export function listRequiredConsentDocuments(config: string | undefined) {
  const versions = readVersionConfig(config);
  return requiredConsentPurposes.map((purpose) => ({ purpose, ...asDocument(versions[purpose]) }));
}

export function assertCurrentConsentVersion(purpose: ConsentPurpose, version: string, config: string | undefined): void {
  const current = readVersionConfig(config)[purpose];
  const configured = typeof current === 'string' ? asVersion(current) : asDocument(current).version;
  if (version !== configured) throw new UnprocessableEntityException();
}
