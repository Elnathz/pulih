import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import type { ConsentPurpose } from '@pulih/contracts';

export const requiredConsentPurposes = ['terms', 'privacy'] as const;
export type RequiredConsentPurpose = typeof requiredConsentPurposes[number];
export const optionalConsentPurposes = ['screening', 'intervention', 'partner_summary', 'notifications'] as const;
export type OptionalConsentPurpose = typeof optionalConsentPurposes[number];

export interface OptionalConsentVersion {
  purpose: OptionalConsentPurpose;
  version: string;
  documentUrl?: string;
}

function parseVersionConfig(config: string | undefined): Record<string, unknown> | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(config ?? '');
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  return parsed as Record<string, unknown>;
}

function readVersionConfig(config: string | undefined): Record<string, unknown> {
  const parsed = parseVersionConfig(config);
  if (!parsed) throw new ServiceUnavailableException();
  return parsed;
}

function parseVersion(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim() || value.length > 64) return null;
  return value;
}

function asVersion(value: unknown): string {
  const version = parseVersion(value);
  if (!version) throw new ServiceUnavailableException();
  return version;
}

function parseDocument(value: unknown): { version: string; documentUrl: string } | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const { version, documentUrl } = value as Record<string, unknown>;
  const parsedVersion = parseVersion(version);
  if (!parsedVersion || typeof documentUrl !== 'string' || documentUrl.length > 2048) return null;
  const url = URL.parse(documentUrl);
  if (!url || url.protocol !== 'https:' || url.username || url.password) return null;
  return { version: parsedVersion, documentUrl: url.href };
}

function asDocument(value: unknown): { version: string; documentUrl: string } {
  const document = parseDocument(value);
  if (!document) throw new ServiceUnavailableException();
  return document;
}

export function listRequiredConsentDocuments(config: string | undefined) {
  const versions = readVersionConfig(config);
  return requiredConsentPurposes.map((purpose) => ({ purpose, ...asDocument(versions[purpose]) }));
}

export function listOptionalConsentVersions(config: string | undefined): OptionalConsentVersion[] {
  const versions = parseVersionConfig(config);
  if (!versions) return [];
  const result: OptionalConsentVersion[] = [];
  for (const purpose of optionalConsentPurposes) {
    const raw = versions[purpose];
    const version = parseVersion(raw);
    if (version) {
      result.push({ purpose, version });
      continue;
    }
    const document = parseDocument(raw);
    if (document) {
      result.push({ purpose, ...document });
    }
  }
  return result;
}

export function assertCurrentConsentVersion(purpose: ConsentPurpose, version: string, config: string | undefined): void {
  const current = readVersionConfig(config)[purpose];
  const configured = typeof current === 'string' ? asVersion(current) : asDocument(current).version;
  if (version !== configured) throw new UnprocessableEntityException();
}
