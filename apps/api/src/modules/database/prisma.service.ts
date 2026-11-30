import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private client?: PrismaClient;

  getClient(): PrismaClient {
    if (!this.client) {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) throw new ServiceUnavailableException();
      this.client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    }
    return this.client;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.$disconnect();
  }
}
