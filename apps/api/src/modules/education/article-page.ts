import { BadRequestException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import type { Prisma } from '../../generated/prisma/client.js';

export function articlePageBoundary(cursor: string | undefined, time: 'publishedAt' | 'createdAt'): Prisma.ArticleWhereInput {
  if (!cursor) return {};
  const decoded = Buffer.from(cursor, 'base64url');
  const [date, id, extra] = decoded.toString().split('|');
  const timestamp = new Date(date ?? '');
  if (decoded.toString('base64url') !== cursor || extra !== undefined || !id || !isUUID(id)
    || !Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== date) {
    throw new BadRequestException();
  }
  return { OR: [{ [time]: { lt: timestamp } }, { [time]: timestamp, id: { lt: id } }] };
}

export function articlePage<T extends { id: string }>(
  rows: T[], limit: number, timestamp: (row: T) => Date | null,
) {
  const data = rows.slice(0, limit);
  const last = data.at(-1);
  const date = last && timestamp(last);
  const nextCursor = rows.length > limit && last && date
    ? Buffer.from(`${date.toISOString()}|${last.id}`).toString('base64url')
    : undefined;
  return { data, meta: { nextCursor } };
}
