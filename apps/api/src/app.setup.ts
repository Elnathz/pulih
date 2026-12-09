import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ApiExceptionFilter, ValidationException } from './common/api-exception.filter.js';

export const API_PREFIX = 'api/v1';
// shortcut: only current DTO fields are named; extend when new validated DTOs are added.
const validationFields = new Set([
  'username', 'timezone', 'adultConsent', 'purpose', 'version', 'granted', 'consentId',
  'slug', 'kind', 'category', 'title', 'summary', 'body', 'sources', 'requiresClinicalReview',
  'revision', 'reason', 'decision', 'status', 'limit', 'cursor', 'search', 'confirmNoClinicalGuidance',
  'from', 'to', 'gamblingStatus', 'urgeLevel', 'triggers', 'note', 'windowDays',
  'trigger', 'templateId', 'triggerCode', 'beforeLevel', 'afterLevel', 'chosenActions', 'skippedSteps', 'readyForKarya', 'completed',
  'bookmarkedOnly', 'parentId', 'targetType', 'targetId', 'reasonCode',
  'scope', 'reportId', 'userId', 'action', 'durationHours', 'activeOnly', 'enabled', 'entityType',
  'skillCode', 'demoOnly', 'displayName', 'description', 'instructions', 'deliverableType',
  'acceptanceCriteria', 'estimatedMinutes', 'rewardIdr', 'quota', 'deadlineAt', 'revisionLimit',
  'paymentCommitment', 'skillRequirements', 'minLevel', 'fundingStatus',
  'q', 'roleView', 'jobId',
  'textBody', 'files', 'objectKey', 'mime', 'sizeBytes', 'targetStatus', 'resolution',
  'assignmentId', 'fileName', 'proofObjectKey', 'amountIdr',
  'direction', 'categoryId', 'includeVoided', 'occurredOn', 'replacement',
  'creditorAlias', 'initialAmountIdr', 'interestBps', 'feesIdr', 'dueOn',
  'principalIdr', 'interestIdr', 'feeIdr', 'paidOn',
  'monthlyAllocationIdr', 'monthlyIncomeIdr', 'essentialsIdr', 'reserveIdr', 'mandatoryObligationsIdr',
  'name', 'targetIdr', 'allocatedOn',
  'platform', 'target', 'observedAt', 'enableTracking', 'evidences',
  'toStatus', 'forwardingChannel', 'officialReference',
  'hideStreak', 'level', 'paydayDay', 'reminderOptIn', 'items', 'id', 'label', 'checked', 'cycleMonth',
  'circleId',
  'startsAt', 'endsAt', 'slotId', 'newSlotId', 'professionalId', 'clientMessageId', 'text', 'lastReadMessageId', 'before', 'unreadOnly',
]);

// Only origins listed explicitly are allowed. No wildcard, so a missing
// CORS_ORIGINS value means cross-origin calls are rejected rather than opened up.
export function parseCorsOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

// Shared by main.ts and the e2e tests so both run the same HTTP setup.
export function configureApp(app: INestApplication): void {
  app.use((request: Request & { requestId?: string }, response: Response, next: NextFunction) => {
    request.requestId = randomUUID();
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.setGlobalPrefix(API_PREFIX);
  app.enableCors({
    origin: parseCorsOrigins(process.env.CORS_ORIGINS),
    exposedHeaders: ['Retry-After'],
  });
  app.useGlobalPipes(new ValidationPipe({
    transform: true, whitelist: true, forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
    exceptionFactory: (errors) => new ValidationException(
      [...new Set(errors.map((error) =>
        error.constraints?.whitelistValidation || !validationFields.has(error.property) ? '_form' : error.property,
      ))].map((field) => ({ field, message: field === '_form' ? 'Field tidak dikenal atau tidak valid.' : 'Nilai tidak valid.' })),
    ),
  }));
  app.useGlobalFilters(new ApiExceptionFilter());
}
