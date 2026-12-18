import { randomUUID } from 'node:crypto';
import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type { NotificationType } from '../../generated/prisma/enums.js';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface NeutralNotificationTemplate {
  entityType: 'conversation' | 'appointment' | 'assignment' | 'gambling_report';
  title: string;
  body: string;
  actionHref: string;
}

export function buildNeutralNotification(
  type: NotificationType,
  entityId?: string | null,
): NeutralNotificationTemplate {
  const safeId = entityId && uuidPattern.test(entityId) ? entityId : null;
  switch (type) {
    case 'MESSAGE_RECEIVED':
      return {
        entityType: 'conversation',
        title: 'Pesan baru di ruang percakapan',
        body: 'Ada pesan baru terkait tugas atau jadwal aktifmu.',
        actionHref: '/notifikasi',
      };
    case 'CONSULTATION_REQUESTED':
      return {
        entityType: 'appointment',
        title: 'Permintaan jadwal baru',
        body: 'Ada permintaan jadwal konsultasi yang menunggu konfirmasi.',
        actionHref: '/professional',
      };
    case 'CONSULTATION_CONFIRMED':
      return {
        entityType: 'appointment',
        title: 'Jadwal konsultasi dikonfirmasi',
        body: 'Permintaan jadwal konsultasimu telah dikonfirmasi.',
        actionHref: '/konsultasi',
      };
    case 'CONSULTATION_CANCELLED':
      return {
        entityType: 'appointment',
        title: 'Pembaruan pembatalan jadwal',
        body: 'Salah satu jadwal konsultasimu mengalami pembatalan.',
        actionHref: '/konsultasi',
      };
    case 'CONSULTATION_COMPLETED':
      return {
        entityType: 'appointment',
        title: 'Sesi konsultasi selesai',
        body: 'Jadwal konsultasimu telah ditandai selesai.',
        actionHref: '/konsultasi',
      };
    case 'KARYA_SUBMISSION_REVIEWED':
      return {
        entityType: 'assignment',
        title: 'Hasil tinjauan tugas Karya',
        body: 'Mitra telah meninjau hasil tugas Karyamu. Silakan periksa.',
        actionHref: safeId ? `/karya/saya/${safeId}` : '/karya/saya',
      };
    case 'KARYA_PAYMENT_CLAIMED':
      return {
        entityType: 'assignment',
        title: 'Pembaruan pembayaran tugas Karya',
        body: 'Mitra menandai pembayaran tugas Karya. Silakan periksa bukti di workspace.',
        actionHref: safeId ? `/karya/saya/${safeId}` : '/karya/saya',
      };
    case 'KARYA_PAYMENT_CONFIRMED':
      return {
        entityType: 'assignment',
        title: 'Konfirmasi penerimaan tugas Karya',
        body: 'Peserta telah mengonfirmasi penerimaan pembayaran tugas Karya.',
        actionHref: '/partner',
      };
    case 'REPORT_STATUS_UPDATED':
      return {
        entityType: 'gambling_report',
        title: 'Status laporan diperbarui',
        body: 'Ada pembaruan status pada laporan yang pernah kamu kirimkan.',
        actionHref: '/laporan-saya',
      };
  }
}

export async function emitNeutralNotification(
  tx: Prisma.TransactionClient,
  params: {
    recipientId: string;
    type: NotificationType;
    entityId?: string | null;
    actionHref?: string | null;
    now?: Date;
  },
): Promise<void> {
  // Partial in-memory mocks in unrelated Vitest specs may omit tx.notification.
  // Outside Vitest, a missing Prisma delegate indicates a stale client and must fail loud.
  const repo = (tx as Partial<Prisma.TransactionClient>).notification;
  if (!repo || typeof repo.create !== 'function') {
    if (process.env.VITEST === 'true') {
      return;
    }
    throw new ServiceUnavailableException();
  }
  const built = buildNeutralNotification(params.type, params.entityId);
  const href =
    params.actionHref && params.actionHref.startsWith('/')
      ? params.actionHref
      : built.actionHref;
  await repo.create({
    data: {
      id: randomUUID(),
      recipientId: params.recipientId,
      type: params.type,
      entityType: built.entityType,
      entityId: params.entityId ?? null,
      title: built.title,
      body: built.body,
      actionHref: href,
      createdAt: params.now ?? new Date(),
    },
  });
}

export function encodeNotificationCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ c: createdAt.toISOString(), i: id }),
    'utf8',
  ).toString('base64url');
}

export function decodeNotificationCursor(raw: string): {
  createdAt: Date;
  id: string;
} {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { c?: unknown; i?: unknown };
    if (
      typeof parsed.c !== 'string' ||
      typeof parsed.i !== 'string' ||
      !uuidPattern.test(parsed.i)
    ) {
      throw new BadRequestException();
    }
    const createdAt = new Date(parsed.c);
    if (!Number.isFinite(createdAt.getTime())) {
      throw new BadRequestException();
    }
    return { createdAt, id: parsed.i };
  } catch {
    throw new BadRequestException();
  }
}
