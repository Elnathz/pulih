import { createHash } from 'node:crypto';
import { BadRequestException, UnprocessableEntityException } from '@nestjs/common';
import type {
  CrisisReferralDto,
  InterventionStepDto,
  InterventionSupportOptionDto,
} from './intervention.dto.js';

export const interventionDisclaimer =
  'Panduan Jeda bersifat bantu diri non-klinis dengan aturan tetap, bukan diagnosis, bukan terapi, dan tidak menjamin kondisi aman.';

const defaultThreshold = 8;

export function buildCrisisReferral(emphasized: boolean): CrisisReferralDto {
  return {
    title: emphasized
      ? 'Dorongan atau tekanan terasa berat saat ini'
      : 'Rujukan bantuan resmi selalu tersedia',
    guidance: emphasized
      ? 'Kamu tidak harus menghadapinya sendiri. Hubungi layanan konseling atau kanal darurat resmi sekarang jika merasa kewalahan atau tidak aman.'
      : 'Jika dorongan sulit dikendalikan atau tekanan terasa berat, kamu bisa langsung membuka kanal bantuan dan rujukan profesional resmi.',
    helpRoute: '/bantuan',
    officialChannelLabel: 'Layanan Sejiwa / Healing119 Kemenkes RI',
    officialChannelUrl: 'https://healing119.id/',
    emphasized,
  };
}

export function evaluateDistressState(input: {
  urgeLevel?: number | null;
  beforeLevel?: number | null;
  afterLevel?: number | null;
  threshold?: number;
}): boolean {
  const limit = input.threshold ?? defaultThreshold;
  const effectiveLevel =
    input.afterLevel ?? input.urgeLevel ?? input.beforeLevel ?? null;
  return effectiveLevel !== null && effectiveLevel >= limit;
}

export function evaluateKaryaEligibility(input: {
  readyForKarya: boolean;
  highDistress: boolean;
}): boolean {
  // PRD FR-11.2 & AGENTS 9: Karya is never offered automatically during high distress.
  return input.readyForKarya && !input.highDistress;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function parseTemplateSteps(raw: unknown): InterventionStepDto[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map((item) => ({
      stepId: asString(item.stepId),
      title: asString(item.title),
      description: asString(item.description),
      optional: typeof item.optional === 'boolean' ? item.optional : true,
    }))
    .filter((step) => step.stepId.length > 0);
}

export function parseSupportOptions(raw: unknown): InterventionSupportOptionDto[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map((item) => ({
      code: asString(item.code),
      label: asString(item.label),
      route: asString(item.route, '/bantuan'),
    }))
    .filter((option) => option.code.length > 0);
}

export function validateChosenActions(
  chosenActions: readonly string[],
  validStepIds: ReadonlySet<string>,
): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const stepId of chosenActions) {
    if (!validStepIds.has(stepId)) {
      throw new UnprocessableEntityException();
    }
    if (!seen.has(stepId)) {
      seen.add(stepId);
      unique.push(stepId);
    }
  }
  return unique;
}

export function interventionRequestHash(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

export interface SessionCursor {
  createdAt: Date;
  id: string;
}

export function encodeSessionCursor(cursor: SessionCursor): string {
  return Buffer.from(
    JSON.stringify({
      createdAt: cursor.createdAt.toISOString(),
      id: cursor.id,
    }),
    'utf8',
  ).toString('base64url');
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function decodeSessionCursor(raw: string): SessionCursor {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { createdAt?: unknown; id?: unknown };
    if (
      typeof parsed.createdAt !== 'string' ||
      typeof parsed.id !== 'string' ||
      !uuidPattern.test(parsed.id)
    ) {
      throw new BadRequestException();
    }
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) throw new BadRequestException();
    return { createdAt, id: parsed.id };
  } catch {
    throw new BadRequestException();
  }
}
