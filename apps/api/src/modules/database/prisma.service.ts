import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

export interface DatabasePoolConfig {
  connectionString: string;
  max: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

const DEFAULT_POOL_MAX = 20;
const DEFAULT_IDLE_TIMEOUT_MS = 30_000;
const DEFAULT_CONNECTION_TIMEOUT_MS = 10_000;

function readBoundedInteger(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Error('Invalid integer pool parameter');
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new Error('Pool parameter out of bounds');
  }
  return parsed;
}

export function readDatabasePoolConfig(env: NodeJS.ProcessEnv): DatabasePoolConfig {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Missing database connection string');
  }
  return {
    connectionString,
    max: readBoundedInteger(env.DATABASE_POOL_MAX, DEFAULT_POOL_MAX, 1, 50),
    idleTimeoutMillis: readBoundedInteger(
      env.DATABASE_POOL_IDLE_TIMEOUT_MS,
      DEFAULT_IDLE_TIMEOUT_MS,
      1_000,
      300_000,
    ),
    connectionTimeoutMillis: readBoundedInteger(
      env.DATABASE_POOL_CONNECTION_TIMEOUT_MS,
      DEFAULT_CONNECTION_TIMEOUT_MS,
      1_000,
      60_000,
    ),
  };
}

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private client?: PrismaClient;

  getClient(): PrismaClient {
    if (!this.client) {
      let config: DatabasePoolConfig;
      try {
        config = readDatabasePoolConfig(process.env);
      } catch {
        throw new ServiceUnavailableException();
      }
      this.client = new PrismaClient({
        adapter: new PrismaPg(config),
      });
    }
    return this.client;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.$disconnect();
  }
}
