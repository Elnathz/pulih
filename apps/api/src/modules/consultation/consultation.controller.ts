import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  AppointmentEnvelopeDto,
  AppointmentListEnvelopeDto,
  AvailabilitySlotEnvelopeDto,
  AvailabilitySlotListEnvelopeDto,
  CancelAppointmentDto,
  CreateAppointmentDto,
  CreateAvailabilitySlotDto,
  ProfessionalListEnvelopeDto,
  RescheduleAppointmentDto,
} from './consultation.dto.js';
import {
  ConsultationService,
  type ConsultationActor,
} from './consultation.service.js';

type ConsultationRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: ConsultationRequest): ConsultationActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    roles: request.identity.profile.roles,
    requestId: request.requestId,
  };
}

function requireIdempotencyKey(value: string | undefined): string {
  if (!value || !isUUID(value)) {
    throw new BadRequestException();
  }
  return value.toLowerCase();
}

@ApiTags('consultation')
@ApiBearerAuth()
@Controller()
export class ConsultationController {
  constructor(private readonly consultation: ConsultationService) {}

  @Get('professionals')
  @Roles('USER', 'PROFESSIONAL', 'ADMIN')
  @ApiOkResponse({ type: ProfessionalListEnvelopeDto })
  async listProfessionals(): Promise<ProfessionalListEnvelopeDto> {
    return { data: await this.consultation.listProfessionals() };
  }

  @Get('professionals/:id/slots')
  @Roles('USER', 'PROFESSIONAL', 'ADMIN')
  @ApiOkResponse({ type: AvailabilitySlotListEnvelopeDto })
  async listProfessionalSlots(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AvailabilitySlotListEnvelopeDto> {
    return { data: await this.consultation.listProfessionalSlots(id) };
  }

  @Post('professional/slots')
  @Roles('PROFESSIONAL', 'ADMIN')
  @ApiCreatedResponse({ type: AvailabilitySlotEnvelopeDto })
  async createSlot(
    @Body() input: CreateAvailabilitySlotDto,
    @Req() request: ConsultationRequest,
  ): Promise<AvailabilitySlotEnvelopeDto> {
    return {
      data: await this.consultation.createProfessionalSlot(
        input,
        actorOf(request),
      ),
    };
  }

  @Post('appointments')
  @Roles('USER')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: AppointmentEnvelopeDto })
  async createAppointment(
    @Body() input: CreateAppointmentDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ConsultationRequest,
  ): Promise<AppointmentEnvelopeDto> {
    return {
      data: await this.consultation.createAppointment(
        input,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }

  @Get('appointments')
  @Roles('USER', 'PROFESSIONAL', 'ADMIN')
  @ApiOkResponse({ type: AppointmentListEnvelopeDto })
  async listAppointments(
    @Req() request: ConsultationRequest,
  ): Promise<AppointmentListEnvelopeDto> {
    return {
      data: await this.consultation.listAppointments(actorOf(request)),
    };
  }

  @Post('appointments/:id/confirm')
  @HttpCode(200)
  @Roles('PROFESSIONAL', 'ADMIN')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: AppointmentEnvelopeDto })
  async confirmAppointment(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ConsultationRequest,
  ): Promise<AppointmentEnvelopeDto> {
    return {
      data: await this.consultation.confirmAppointment(
        id,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('appointments/:id/cancel')
  @HttpCode(200)
  @Roles('USER', 'PROFESSIONAL')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: AppointmentEnvelopeDto })
  async cancelAppointment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: CancelAppointmentDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ConsultationRequest,
  ): Promise<AppointmentEnvelopeDto> {
    return {
      data: await this.consultation.cancelAppointment(
        id,
        input,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('appointments/:id/reschedule')
  @Roles('USER')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: AppointmentEnvelopeDto })
  async rescheduleAppointment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: RescheduleAppointmentDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ConsultationRequest,
  ): Promise<AppointmentEnvelopeDto> {
    return {
      data: await this.consultation.rescheduleAppointment(
        id,
        input,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('appointments/:id/complete')
  @HttpCode(200)
  @Roles('PROFESSIONAL', 'ADMIN')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: AppointmentEnvelopeDto })
  async completeAppointment(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ConsultationRequest,
  ): Promise<AppointmentEnvelopeDto> {
    return {
      data: await this.consultation.completeAppointment(
        id,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }
}
