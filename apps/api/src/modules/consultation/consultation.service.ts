import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  AppointmentStatus,
  AvailabilitySlotKind,
  AvailabilitySlotStatus,
  ProfessionalCategory,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../database/prisma.service.js';
import { emitNeutralNotification } from '../notifications/notifications-rules.js';
import {
  CONSULTATION_NON_CLINICAL_NOTICE,
  CONSULTATION_SANDBOX_NOTICE,
  consultationRequestHash,
  decryptAppointmentNote,
  encryptAppointmentNote,
  resolveSlotReleaseStatus,
  sanitizeConsultationText,
  validateSlotWindow,
} from './consultation-rules.js';
import type {
  AppointmentItemDto,
  AvailabilitySlotItemDto,
  CancelAppointmentDto,
  CreateAppointmentDto,
  CreateAvailabilitySlotDto,
  ProfessionalItemDto,
  RescheduleAppointmentDto,
} from './consultation.dto.js';

const idempotencyLifetime = 86_400_000;
const holdDurationMs = 15 * 60_000;

export interface ConsultationActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

interface SlotRow {
  id: string;
  professionalId: string;
  startsAt: Date;
  endsAt: Date;
  kind: AvailabilitySlotKind;
  feeIdr: bigint | null;
  status: AvailabilitySlotStatus;
  demoOnly: boolean;
}

interface AppointmentRow {
  id: string;
  slotId: string;
  professionalId: string;
  userId: string;
  status: AppointmentStatus;
  demoOnly: boolean;
  noteCiphertext: string | null;
  cancelReason: string | null;
  supersedesId: string | null;
  requestedAt: Date;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  completedAt: Date | null;
  expiresAt: Date | null;
  slot: SlotRow;
  professional: {
    id: string;
    userId: string | null;
    displayName: string;
    category: ProfessionalCategory;
    demoOnly: boolean;
  };
  conversation?: { id: string } | null;
}

interface LockedSlotRow {
  id: string;
  professional_id: string;
  professional_user_id: string | null;
  professional_active: boolean;
  professional_verified: boolean;
  professional_demo_only: boolean;
  starts_at: Date;
  ends_at: Date;
  status: AvailabilitySlotStatus;
  demo_only: boolean;
}

function toSlotDto(row: SlotRow): AvailabilitySlotItemDto {
  return {
    id: row.id,
    professionalId: row.professionalId,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    kind: row.kind,
    feeIdr: row.feeIdr !== null ? row.feeIdr.toString() : null,
    status: row.status,
    demoOnly: row.demoOnly,
  };
}

function toAppointmentDto(row: AppointmentRow): AppointmentItemDto {
  const note =
    row.noteCiphertext !== null
      ? decryptAppointmentNote(row.noteCiphertext, row.userId, row.id)
      : null;
  return {
    id: row.id,
    slotId: row.slotId,
    userId: row.userId,
    status: row.status,
    demoOnly: row.demoOnly,
    note,
    cancelReason: row.cancelReason,
    supersedesId: row.supersedesId,
    professional: {
      id: row.professional.id,
      displayName: row.professional.displayName,
      category: row.professional.category,
      demoOnly: row.professional.demoOnly,
    },
    slot: toSlotDto(row.slot),
    conversationId: row.conversation?.id ?? null,
    requestedAt: row.requestedAt.toISOString(),
    confirmedAt: row.confirmedAt ? row.confirmedAt.toISOString() : null,
    cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    sandboxNotice: CONSULTATION_SANDBOX_NOTICE,
    nonClinicalNotice: CONSULTATION_NON_CLINICAL_NOTICE,
  };
}

const appointmentInclude = {
  slot: true,
  professional: {
    select: {
      id: true,
      userId: true,
      displayName: true,
      category: true,
      demoOnly: true,
    },
  },
  conversation: { select: { id: true } },
} as const;

@Injectable()
export class ConsultationService {
  constructor(private readonly database: PrismaService) {}

  async listProfessionals(): Promise<ProfessionalItemDto[]> {
    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        await this.sweepExpiredHolds(tx, now);
        const rows = await tx.professional.findMany({
          where: { active: true, verificationStatus: 'VERIFIED' },
          include: {
            slots: {
              where: { status: 'OPEN', startsAt: { gt: now } },
              select: { id: true },
            },
          },
          orderBy: [{ displayName: 'asc' }, { id: 'asc' }],
        });
        return rows.map((row) => ({
          id: row.id,
          displayName: row.displayName,
          category: row.category,
          specialties: Array.isArray(row.specialties)
            ? row.specialties.filter(
                (item): item is string => typeof item === 'string',
              )
            : [],
          serviceScope: row.serviceScope,
          bio: row.bio,
          demoOnly: row.demoOnly,
          verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
          openSlotCount: row.slots.length,
          sandboxNotice: CONSULTATION_SANDBOX_NOTICE,
          nonClinicalNotice: CONSULTATION_NON_CLINICAL_NOTICE,
        }));
      }),
    );
  }

  async listProfessionalSlots(
    professionalId: string,
  ): Promise<AvailabilitySlotItemDto[]> {
    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const professional = await tx.professional.findUnique({
          where: { id: professionalId },
          select: { id: true, active: true, verificationStatus: true },
        });
        if (
          !professional ||
          !professional.active ||
          professional.verificationStatus !== 'VERIFIED'
        ) {
          throw new NotFoundException();
        }
        await this.sweepExpiredHolds(tx, now, professionalId);
        const rows = await tx.availabilitySlot.findMany({
          where: {
            professionalId,
            status: 'OPEN',
            startsAt: { gt: now },
          },
          orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        });
        return rows.map(toSlotDto);
      }),
    );
  }

  async createProfessionalSlot(
    input: CreateAvailabilitySlotDto,
    actor: ConsultationActor,
  ): Promise<AvailabilitySlotItemDto> {
    const now = new Date();
    const { startsAt, endsAt } = validateSlotWindow(
      input.startsAt,
      input.endsAt,
      now,
    );
    const kind: AvailabilitySlotKind = input.kind ?? 'FREE_INTRO';
    const feeIdr =
      kind === 'FREE_INTRO'
        ? 0n
        : input.feeIdr !== undefined
          ? BigInt(input.feeIdr)
          : null;
    if (kind === 'FREE_INTRO' && input.feeIdr && BigInt(input.feeIdr) > 0n) {
      throw new UnprocessableEntityException();
    }

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const isAdmin = actor.roles.includes('ADMIN');
        let professional: {
          id: string;
          userId: string | null;
          active: boolean;
          verificationStatus: string;
          demoOnly: boolean;
        } | null = null;

        if (isAdmin && input.professionalId) {
          const target = await tx.professional.findUnique({
            where: { id: input.professionalId },
            select: {
              id: true,
              userId: true,
              active: true,
              verificationStatus: true,
              demoOnly: true,
            },
          });
          if (!target || !target.active || target.verificationStatus !== 'VERIFIED') {
            throw new NotFoundException();
          }
          if (!target.demoOnly || target.userId !== null) {
            throw new ForbiddenException();
          }
          professional = target;
        } else {
          const owned = await tx.professional.findUnique({
            where: { userId: actor.profileId },
            select: {
              id: true,
              userId: true,
              active: true,
              verificationStatus: true,
              demoOnly: true,
            },
          });
          if (
            !owned ||
            !owned.active ||
            owned.verificationStatus !== 'VERIFIED' ||
            (input.professionalId && input.professionalId !== owned.id)
          ) {
            throw new ForbiddenException();
          }
          professional = owned;
        }

        await this.sweepExpiredHolds(tx, now, professional.id);

        const overlapping = await tx.availabilitySlot.findFirst({
          where: {
            professionalId: professional.id,
            status: { in: ['OPEN', 'HELD', 'BOOKED'] },
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
          },
          select: { id: true },
        });
        if (overlapping) {
          throw new ConflictException();
        }

        const slotId = randomUUID();
        const created = await tx.availabilitySlot.create({
          data: {
            id: slotId,
            professionalId: professional.id,
            startsAt,
            endsAt,
            kind,
            feeIdr,
            status: 'OPEN',
            demoOnly: professional.demoOnly,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONSULTATION_SLOT_CREATED',
            entityType: 'availability_slot',
            entityId: slotId,
            requestId: actor.requestId,
            metadata: {
              professionalId: professional.id,
              demoOnly: professional.demoOnly,
              kind,
            },
            occurredAt: now,
          },
        });
        return toSlotDto(created);
      }),
    );
  }

  async createAppointment(
    input: CreateAppointmentDto,
    actor: ConsultationActor,
    key: string,
  ): Promise<AppointmentItemDto> {
    const cleanedNote =
      input.note !== undefined && input.note.trim().length > 0
        ? sanitizeConsultationText(input.note, 500)
        : null;
    const operation = 'consultation.appointment.create';
    const requestHash = consultationRequestHash([
      operation,
      actor.profileId,
      input.slotId,
      cleanedNote,
    ]);

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.appointment.findUnique({
            where: { id: replay.resourceId },
            include: appointmentInclude,
          });
          if (!existing) throw new ConflictException();
          return toAppointmentDto(existing);
        }

        await this.sweepExpiredHolds(tx, now);
        const locked = await this.lockSlot(tx, input.slotId);
        if (!locked) {
          throw new NotFoundException();
        }
        if (!locked.professional_active || !locked.professional_verified) {
          throw new ConflictException();
        }
        if (locked.professional_user_id === actor.profileId) {
          throw new ForbiddenException();
        }
        if (
          locked.status !== 'OPEN' ||
          locked.starts_at.getTime() <= now.getTime()
        ) {
          throw new ConflictException();
        }

        const appointmentId = randomUUID();
        const noteCiphertext =
          cleanedNote !== null
            ? encryptAppointmentNote(cleanedNote, actor.profileId, appointmentId)
            : null;

        await tx.availabilitySlot.update({
          where: { id: locked.id },
          data: { status: 'HELD' },
        });

        const created = await tx.appointment.create({
          data: {
            id: appointmentId,
            slotId: locked.id,
            professionalId: locked.professional_id,
            userId: actor.profileId,
            status: 'REQUESTED',
            demoOnly: locked.demo_only || locked.professional_demo_only,
            noteCiphertext,
            requestedAt: now,
            expiresAt: new Date(now.getTime() + holdDurationMs),
          },
          include: appointmentInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: appointmentId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONSULTATION_APPOINTMENT_REQUESTED',
            entityType: 'appointment',
            entityId: appointmentId,
            requestId: actor.requestId,
            metadata: {
              slotId: locked.id,
              professionalId: locked.professional_id,
              demoOnly: created.demoOnly,
            },
            occurredAt: now,
          },
        });

        if (locked.professional_user_id) {
          await emitNeutralNotification(tx, {
            recipientId: locked.professional_user_id,
            type: 'CONSULTATION_REQUESTED',
            entityId: appointmentId,
            actionHref: '/professional',
            now,
          });
        }

        return toAppointmentDto(created);
      }),
    );
  }

  async listAppointments(
    actor: ConsultationActor,
  ): Promise<AppointmentItemDto[]> {
    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        await this.sweepExpiredHolds(tx, now);
        const orClauses: Prisma.AppointmentWhereInput[] = [
          { userId: actor.profileId },
          { professional: { userId: actor.profileId } },
        ];
        if (actor.roles.includes('ADMIN')) {
          orClauses.push({
            demoOnly: true,
            professional: { userId: null },
          });
        }
        const rows = await tx.appointment.findMany({
          where: { OR: orClauses },
          include: appointmentInclude,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 50,
        });
        return rows.map(toAppointmentDto);
      }),
    );
  }

  async confirmAppointment(
    appointmentId: string,
    actor: ConsultationActor,
    key: string,
  ): Promise<AppointmentItemDto> {
    const operation = 'consultation.appointment.confirm';
    const requestHash = consultationRequestHash([
      operation,
      actor.profileId,
      appointmentId,
    ]);

    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.appointment.findUnique({
            where: { id: replay.resourceId },
            include: appointmentInclude,
          });
          if (!existing) throw new ConflictException();
          return { outcome: 'ok' as const, dto: toAppointmentDto(existing) };
        }

        await this.lockAppointment(tx, appointmentId);
        const row = await tx.appointment.findUnique({
          where: { id: appointmentId },
          include: appointmentInclude,
        });
        if (!row) throw new NotFoundException();

        const isAdminSandbox =
          actor.roles.includes('ADMIN') &&
          row.demoOnly &&
          row.professional.userId === null;
        const isOwningProfessional = row.professional.userId === actor.profileId;
        if (!isOwningProfessional && !isAdminSandbox) {
          throw new ForbiddenException();
        }
        if (this.isHoldExpired(row, now)) {
          await this.expireHoldInTx(tx, row, now);
          return { outcome: 'expired' as const };
        }
        if (row.status !== 'REQUESTED') {
          throw new ConflictException();
        }

        await this.lockSlot(tx, row.slotId);
        await tx.availabilitySlot.update({
          where: { id: row.slotId },
          data: { status: 'BOOKED' },
        });

        if (row.professional.userId) {
          const existingConv = await tx.conversation.findUnique({
            where: { appointmentId: row.id },
            select: { id: true },
          });
          if (!existingConv) {
            const convId = randomUUID();
            await tx.conversation.create({
              data: {
                id: convId,
                kind: 'CONSULTATION',
                appointmentId: row.id,
                status: 'OPEN',
                members: {
                  create: [
                    { userId: row.userId, joinedAt: now },
                    { userId: row.professional.userId, joinedAt: now },
                  ],
                },
              },
            });
          }
        }

        const updated = await tx.appointment.update({
          where: { id: row.id },
          data: { status: 'CONFIRMED', confirmedAt: now },
          include: appointmentInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: row.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONSULTATION_APPOINTMENT_CONFIRMED',
            entityType: 'appointment',
            entityId: row.id,
            requestId: actor.requestId,
            metadata: { oldStatus: 'REQUESTED', newStatus: 'CONFIRMED' },
            occurredAt: now,
          },
        });

        await emitNeutralNotification(tx, {
          recipientId: row.userId,
          type: 'CONSULTATION_CONFIRMED',
          entityId: row.id,
          actionHref: '/konsultasi',
          now,
        });

        return { outcome: 'ok' as const, dto: toAppointmentDto(updated) };
      }),
    );
    if (result.outcome === 'expired') {
      throw new ConflictException();
    }
    return result.dto;
  }

  async cancelAppointment(
    appointmentId: string,
    input: CancelAppointmentDto,
    actor: ConsultationActor,
    key: string,
  ): Promise<AppointmentItemDto> {
    const reason =
      input.reason !== undefined && input.reason.trim().length > 0
        ? sanitizeConsultationText(input.reason, 250)
        : null;
    const operation = 'consultation.appointment.cancel';
    const requestHash = consultationRequestHash([
      operation,
      actor.profileId,
      appointmentId,
      reason,
    ]);

    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.appointment.findUnique({
            where: { id: replay.resourceId },
            include: appointmentInclude,
          });
          if (!existing) throw new ConflictException();
          return { outcome: 'ok' as const, dto: toAppointmentDto(existing) };
        }

        await this.lockAppointment(tx, appointmentId);
        const row = await tx.appointment.findUnique({
          where: { id: appointmentId },
          include: appointmentInclude,
        });
        if (!row) throw new NotFoundException();

        const isParticipant =
          row.userId === actor.profileId ||
          row.professional.userId === actor.profileId;
        if (!isParticipant) {
          throw new NotFoundException();
        }
        if (this.isHoldExpired(row, now)) {
          await this.expireHoldInTx(tx, row, now);
          return { outcome: 'expired' as const };
        }
        if (row.status !== 'REQUESTED' && row.status !== 'CONFIRMED') {
          throw new ConflictException();
        }

        await this.lockSlot(tx, row.slotId);
        const expectedCancelSlotStatus =
          row.status === 'CONFIRMED' ? 'BOOKED' : 'HELD';
        await tx.availabilitySlot.updateMany({
          where: { id: row.slotId, status: expectedCancelSlotStatus },
          data: { status: resolveSlotReleaseStatus(row.slot.startsAt, now) },
        });

        await tx.conversation.updateMany({
          where: { appointmentId: row.id },
          data: { status: 'READ_ONLY' },
        });

        const updated = await tx.appointment.update({
          where: { id: row.id },
          data: {
            status: 'CANCELLED',
            cancelledAt: now,
            cancelReason: reason,
          },
          include: appointmentInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: row.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONSULTATION_APPOINTMENT_CANCELLED',
            entityType: 'appointment',
            entityId: row.id,
            requestId: actor.requestId,
            metadata: { oldStatus: row.status, newStatus: 'CANCELLED' },
            occurredAt: now,
          },
        });

        const notifyTarget =
          actor.profileId === row.userId
            ? row.professional.userId
            : row.userId;
        if (notifyTarget) {
          await emitNeutralNotification(tx, {
            recipientId: notifyTarget,
            type: 'CONSULTATION_CANCELLED',
            entityId: row.id,
            actionHref:
              notifyTarget === row.userId ? '/konsultasi' : '/professional',
            now,
          });
        }

        return { outcome: 'ok' as const, dto: toAppointmentDto(updated) };
      }),
    );
    if (result.outcome === 'expired') {
      throw new ConflictException();
    }
    return result.dto;
  }

  async rescheduleAppointment(
    appointmentId: string,
    input: RescheduleAppointmentDto,
    actor: ConsultationActor,
    key: string,
  ): Promise<AppointmentItemDto> {
    const cleanedNote =
      input.note !== undefined && input.note.trim().length > 0
        ? sanitizeConsultationText(input.note, 500)
        : null;
    const operation = 'consultation.appointment.reschedule';
    const requestHash = consultationRequestHash([
      operation,
      actor.profileId,
      appointmentId,
      input.newSlotId,
      cleanedNote,
    ]);

    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.appointment.findUnique({
            where: { id: replay.resourceId },
            include: appointmentInclude,
          });
          if (!existing) throw new ConflictException();
          return { outcome: 'ok' as const, dto: toAppointmentDto(existing) };
        }

        await this.lockAppointment(tx, appointmentId);
        const oldRow = await tx.appointment.findUnique({
          where: { id: appointmentId },
          include: appointmentInclude,
        });
        if (!oldRow || oldRow.userId !== actor.profileId) {
          throw new NotFoundException();
        }
        if (this.isHoldExpired(oldRow, now)) {
          await this.expireHoldInTx(tx, oldRow, now);
          return { outcome: 'expired' as const };
        }
        if (oldRow.status !== 'REQUESTED' && oldRow.status !== 'CONFIRMED') {
          throw new ConflictException();
        }
        if (oldRow.slotId === input.newSlotId) {
          throw new UnprocessableEntityException();
        }

        await this.sweepExpiredHolds(tx, now);
        const [firstSlotId, secondSlotId] =
          oldRow.slotId < input.newSlotId
            ? [oldRow.slotId, input.newSlotId]
            : [input.newSlotId, oldRow.slotId];
        const firstLocked = await this.lockSlot(tx, firstSlotId);
        const secondLocked = await this.lockSlot(tx, secondSlotId);
        const newSlot =
          firstSlotId === input.newSlotId ? firstLocked : secondLocked;
        if (!newSlot) throw new NotFoundException();
        if (
          !newSlot.professional_active ||
          !newSlot.professional_verified ||
          newSlot.status !== 'OPEN' ||
          newSlot.starts_at.getTime() <= now.getTime()
        ) {
          throw new ConflictException();
        }
        if (newSlot.professional_user_id === actor.profileId) {
          throw new ForbiddenException();
        }

        const expectedOldSlotStatus =
          oldRow.status === 'CONFIRMED' ? 'BOOKED' : 'HELD';
        await tx.availabilitySlot.updateMany({
          where: { id: oldRow.slotId, status: expectedOldSlotStatus },
          data: { status: resolveSlotReleaseStatus(oldRow.slot.startsAt, now) },
        });
        await tx.appointment.update({
          where: { id: oldRow.id },
          data: {
            status: 'CANCELLED',
            cancelledAt: now,
            cancelReason: 'Dijadwalkan ulang oleh pengguna',
          },
        });
        await tx.conversation.updateMany({
          where: { appointmentId: oldRow.id },
          data: { status: 'READ_ONLY' },
        });

        await tx.availabilitySlot.update({
          where: { id: newSlot.id },
          data: { status: 'HELD' },
        });

        const nextId = randomUUID();
        const noteCiphertext =
          cleanedNote !== null
            ? encryptAppointmentNote(cleanedNote, actor.profileId, nextId)
            : null;

        const successor = await tx.appointment.create({
          data: {
            id: nextId,
            slotId: newSlot.id,
            professionalId: newSlot.professional_id,
            userId: actor.profileId,
            status: 'REQUESTED',
            demoOnly: newSlot.demo_only || newSlot.professional_demo_only,
            noteCiphertext,
            supersedesId: oldRow.id,
            requestedAt: now,
            expiresAt: new Date(now.getTime() + holdDurationMs),
          },
          include: appointmentInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: nextId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONSULTATION_APPOINTMENT_RESCHEDULED',
            entityType: 'appointment',
            entityId: nextId,
            requestId: actor.requestId,
            metadata: {
              supersedesId: oldRow.id,
              newSlotId: newSlot.id,
            },
            occurredAt: now,
          },
        });

        return { outcome: 'ok' as const, dto: toAppointmentDto(successor) };
      }),
    );
    if (result.outcome === 'expired') {
      throw new ConflictException();
    }
    return result.dto;
  }

  async completeAppointment(
    appointmentId: string,
    actor: ConsultationActor,
    key: string,
  ): Promise<AppointmentItemDto> {
    const operation = 'consultation.appointment.complete';
    const requestHash = consultationRequestHash([
      operation,
      actor.profileId,
      appointmentId,
    ]);

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.appointment.findUnique({
            where: { id: replay.resourceId },
            include: appointmentInclude,
          });
          if (!existing) throw new ConflictException();
          return toAppointmentDto(existing);
        }

        await this.lockAppointment(tx, appointmentId);
        const row = await tx.appointment.findUnique({
          where: { id: appointmentId },
          include: appointmentInclude,
        });
        if (!row) throw new NotFoundException();

        const isAdminSandbox =
          actor.roles.includes('ADMIN') &&
          row.demoOnly &&
          row.professional.userId === null;
        const isOwningProfessional = row.professional.userId === actor.profileId;
        if (!isOwningProfessional && !isAdminSandbox) {
          throw new ForbiddenException();
        }
        if (row.status !== 'CONFIRMED') {
          throw new ConflictException();
        }

        await tx.conversation.updateMany({
          where: { appointmentId: row.id },
          data: { status: 'READ_ONLY' },
        });

        const updated = await tx.appointment.update({
          where: { id: row.id },
          data: { status: 'COMPLETED', completedAt: now },
          include: appointmentInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: row.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONSULTATION_APPOINTMENT_COMPLETED',
            entityType: 'appointment',
            entityId: row.id,
            requestId: actor.requestId,
            metadata: { oldStatus: 'CONFIRMED', newStatus: 'COMPLETED' },
            occurredAt: now,
          },
        });

        await emitNeutralNotification(tx, {
          recipientId: row.userId,
          type: 'CONSULTATION_COMPLETED',
          entityId: row.id,
          actionHref: '/konsultasi',
          now,
        });

        return toAppointmentDto(updated);
      }),
    );
  }

  private isHoldExpired(
    row: { status: AppointmentStatus; expiresAt: Date | null },
    now: Date,
  ): boolean {
    return (
      row.status === 'REQUESTED' &&
      row.expiresAt !== null &&
      row.expiresAt.getTime() <= now.getTime()
    );
  }

  private async expireHoldInTx(
    tx: Prisma.TransactionClient,
    row: AppointmentRow,
    now: Date,
  ): Promise<void> {
    await this.lockSlot(tx, row.slotId);
    await tx.appointment.updateMany({
      where: { id: row.id, status: 'REQUESTED' },
      data: { status: 'EXPIRED' },
    });
    await tx.availabilitySlot.updateMany({
      where: { id: row.slotId, status: 'HELD' },
      data: { status: resolveSlotReleaseStatus(row.slot.startsAt, now) },
    });
    await tx.conversation.updateMany({
      where: { appointmentId: row.id },
      data: { status: 'READ_ONLY' },
    });
  }

  private async lockAppointment(
    tx: Prisma.TransactionClient,
    appointmentId: string,
  ): Promise<void> {
    const rawExecutor = (
      tx as unknown as {
        $queryRaw?: <R = unknown>(
          query: TemplateStringsArray,
          ...values: unknown[]
        ) => Promise<R>;
      }
    ).$queryRaw;
    if (typeof rawExecutor === 'function') {
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT a.id
        FROM pulih_private.appointments a
        WHERE a.id = ${appointmentId}::uuid
        FOR UPDATE
      `;
    }
  }

  private async sweepExpiredHolds(
    tx: Prisma.TransactionClient,
    now: Date,
    professionalId?: string,
  ): Promise<void> {
    const expired = await tx.appointment.findMany({
      where: {
        status: 'REQUESTED',
        expiresAt: { lte: now },
        ...(professionalId ? { professionalId } : {}),
      },
      select: {
        id: true,
        slotId: true,
        slot: { select: { startsAt: true, status: true } },
      },
      orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
      take: 50,
    });
    for (const row of expired) {
      const result = await tx.appointment.updateMany({
        where: { id: row.id, status: 'REQUESTED', expiresAt: { lte: now } },
        data: { status: 'EXPIRED' },
      });
      if (result.count > 0) {
        await tx.conversation.updateMany({
          where: { appointmentId: row.id },
          data: { status: 'READ_ONLY' },
        });
        if (row.slot.status === 'HELD') {
          await tx.availabilitySlot.updateMany({
            where: { id: row.slotId, status: 'HELD' },
            data: { status: resolveSlotReleaseStatus(row.slot.startsAt, now) },
          });
        }
      }
    }
  }

  private async lockSlot(
    tx: Prisma.TransactionClient,
    slotId: string,
  ): Promise<LockedSlotRow | null> {
    const rows = await tx.$queryRaw<LockedSlotRow[]>`
      SELECT
        s.id,
        s.professional_id,
        p.user_id AS professional_user_id,
        p.active AS professional_active,
        (p.verification_status = 'VERIFIED') AS professional_verified,
        p.demo_only AS professional_demo_only,
        s.starts_at,
        s.ends_at,
        s.status,
        s.demo_only
      FROM pulih_private.availability_slots s
      INNER JOIN pulih_private.professionals p ON p.id = s.professional_id
      WHERE s.id = ${slotId}::uuid
      FOR UPDATE OF s
    `;
    return rows[0] ?? null;
  }

  private async findIdempotentReplay(
    tx: Prisma.TransactionClient,
    userId: string,
    key: string,
    operation: string,
    requestHash: string,
    now: Date,
  ): Promise<{ resourceId: string } | null> {
    await tx.idempotencyKey.deleteMany({
      where: { userId, key, operation, expiresAt: { lte: now } },
    });
    const existing = await tx.idempotencyKey.findUnique({
      where: { userId_operation_key: { userId, operation, key } },
    });
    if (!existing) return null;
    if (existing.requestHash !== requestHash) {
      throw new ConflictException();
    }
    return { resourceId: existing.resourceId };
  }

  private async withDatabase<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
