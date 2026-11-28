import { Injectable } from '@nestjs/common';

export interface HealthStatus {
  status: 'ok';
}

@Injectable()
export class HealthService {
  // Liveness only. It must never expose versions, env values, or secrets.
  check(): HealthStatus {
    return { status: 'ok' };
  }
}
