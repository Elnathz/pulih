import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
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
  CreateTransactionDto,
  FinanceCategoriesQueryDto,
  FinanceCategoryListEnvelopeDto,
  FinanceSummaryEnvelopeDto,
  FinanceSummaryQueryDto,
  FinanceTransactionEnvelopeDto,
  FinanceTransactionListEnvelopeDto,
  FinanceTransactionsQueryDto,
  VoidTransactionDto,
  VoidTransactionEnvelopeDto,
} from './finance.dto.js';
import { FinanceService, type FinanceActor } from './finance.service.js';

type FinanceRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: FinanceRequest): FinanceActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    timezone: request.identity.profile.timezone,
    requestId: request.requestId,
  };
}

function requireIdempotencyKey(value: string | undefined): string {
  if (!value || !isUUID(value)) {
    throw new BadRequestException();
  }
  return value.toLowerCase();
}

@ApiTags('finance')
@ApiBearerAuth()
@Roles('USER')
@Controller('finance')
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Get('categories')
  @ApiOkResponse({ type: FinanceCategoryListEnvelopeDto })
  async listCategories(
    @Req() request: FinanceRequest,
    @Query() query: FinanceCategoriesQueryDto,
  ): Promise<FinanceCategoryListEnvelopeDto> {
    return {
      data: await this.finance.listCategories(actorOf(request), query),
    };
  }

  @Get('transactions')
  @ApiOkResponse({ type: FinanceTransactionListEnvelopeDto })
  listTransactions(
    @Req() request: FinanceRequest,
    @Query() query: FinanceTransactionsQueryDto,
  ): Promise<FinanceTransactionListEnvelopeDto> {
    return this.finance.listTransactions(actorOf(request), query);
  }

  @Post('transactions')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: FinanceTransactionEnvelopeDto })
  async createTransaction(
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreateTransactionDto,
  ): Promise<FinanceTransactionEnvelopeDto> {
    return {
      data: await this.finance.createTransaction(
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('transactions/:id/void')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: VoidTransactionEnvelopeDto })
  async voidTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: VoidTransactionDto,
  ): Promise<VoidTransactionEnvelopeDto> {
    return {
      data: await this.finance.voidTransaction(
        id,
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Get('summary')
  @ApiOkResponse({ type: FinanceSummaryEnvelopeDto })
  async getSummary(
    @Req() request: FinanceRequest,
    @Query() query: FinanceSummaryQueryDto,
  ): Promise<FinanceSummaryEnvelopeDto> {
    return {
      data: await this.finance.getSummary(actorOf(request), query),
    };
  }
}
