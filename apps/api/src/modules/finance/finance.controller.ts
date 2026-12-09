import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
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
  CreateDebtDto,
  CreateFinancialGoalDto,
  CreateTransactionDto,
  DebtEnvelopeDto,
  DebtListEnvelopeDto,
  DebtPaymentActionEnvelopeDto,
  DebtProjectionEnvelopeDto,
  DebtProjectionQueryDto,
  FinanceCategoriesQueryDto,
  FinanceCategoryListEnvelopeDto,
  FinanceDebtsQueryDto,
  FinanceGoalsQueryDto,
  FinanceKaryaImportListEnvelopeDto,
  FinanceSummaryEnvelopeDto,
  FinanceSummaryQueryDto,
  FinanceTransactionEnvelopeDto,
  FinanceTransactionListEnvelopeDto,
  FinanceTransactionsQueryDto,
  FinancialGoalEnvelopeDto,
  FinancialGoalListEnvelopeDto,
  GoalAllocationActionEnvelopeDto,
  ImportKaryaPaymentDto,
  ImportKaryaPaymentEnvelopeDto,
  PaydayOverviewEnvelopeDto,
  PaydayQueryDto,
  RecordDebtPaymentDto,
  RecordGoalAllocationDto,
  TogglePaydayItemDto,
  UpdateFinancialGoalDto,
  UpsertPaydayPlanDto,
  VoidFinanceRecordDto,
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

  @Get('import-karya')
  @ApiOkResponse({ type: FinanceKaryaImportListEnvelopeDto })
  async listImportableKaryaPayments(
    @Req() request: FinanceRequest,
  ): Promise<FinanceKaryaImportListEnvelopeDto> {
    return {
      data: await this.finance.listImportableKaryaPayments(actorOf(request)),
    };
  }

  @Post('import-karya/:paymentId')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: ImportKaryaPaymentEnvelopeDto })
  async importKaryaPayment(
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: ImportKaryaPaymentDto,
  ): Promise<ImportKaryaPaymentEnvelopeDto> {
    return {
      data: await this.finance.importKaryaPayment(
        paymentId,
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

  @Get('debts')
  @ApiOkResponse({ type: DebtListEnvelopeDto })
  async listDebts(
    @Req() request: FinanceRequest,
    @Query() query: FinanceDebtsQueryDto,
  ): Promise<DebtListEnvelopeDto> {
    return {
      data: await this.finance.listDebts(actorOf(request), query),
    };
  }

  @Post('debts')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: DebtEnvelopeDto })
  async createDebt(
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreateDebtDto,
  ): Promise<DebtEnvelopeDto> {
    return {
      data: await this.finance.createDebt(
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('debts/:id/payments')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: DebtPaymentActionEnvelopeDto })
  async recordDebtPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: RecordDebtPaymentDto,
  ): Promise<DebtPaymentActionEnvelopeDto> {
    return {
      data: await this.finance.recordDebtPayment(
        id,
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('debts/:id/payments/:paymentId/void')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: DebtPaymentActionEnvelopeDto })
  async voidDebtPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: VoidFinanceRecordDto,
  ): Promise<DebtPaymentActionEnvelopeDto> {
    return {
      data: await this.finance.voidDebtPayment(
        id,
        paymentId,
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Get('debts/:id/projection')
  @ApiOkResponse({ type: DebtProjectionEnvelopeDto })
  async getDebtProjection(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: FinanceRequest,
    @Query() query: DebtProjectionQueryDto,
  ): Promise<DebtProjectionEnvelopeDto> {
    return {
      data: await this.finance.getDebtProjection(id, actorOf(request), query),
    };
  }

  @Get('goals')
  @ApiOkResponse({ type: FinancialGoalListEnvelopeDto })
  async listGoals(
    @Req() request: FinanceRequest,
    @Query() query: FinanceGoalsQueryDto,
  ): Promise<FinancialGoalListEnvelopeDto> {
    return {
      data: await this.finance.listGoals(actorOf(request), query),
    };
  }

  @Post('goals')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: FinancialGoalEnvelopeDto })
  async createGoal(
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreateFinancialGoalDto,
  ): Promise<FinancialGoalEnvelopeDto> {
    return {
      data: await this.finance.createGoal(
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Patch('goals/:id')
  @ApiOkResponse({ type: FinancialGoalEnvelopeDto })
  async updateGoal(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: FinanceRequest,
    @Body() input: UpdateFinancialGoalDto,
  ): Promise<FinancialGoalEnvelopeDto> {
    return {
      data: await this.finance.updateGoal(id, actorOf(request), input),
    };
  }

  @Post('goals/:id/allocations')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: GoalAllocationActionEnvelopeDto })
  async recordGoalAllocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: RecordGoalAllocationDto,
  ): Promise<GoalAllocationActionEnvelopeDto> {
    return {
      data: await this.finance.recordGoalAllocation(
        id,
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Post('goals/:id/allocations/:allocationId/void')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiCreatedResponse({ type: GoalAllocationActionEnvelopeDto })
  async voidGoalAllocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('allocationId', ParseUUIDPipe) allocationId: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: VoidFinanceRecordDto,
  ): Promise<GoalAllocationActionEnvelopeDto> {
    return {
      data: await this.finance.voidGoalAllocation(
        id,
        allocationId,
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Get('payday')
  @ApiOkResponse({ type: PaydayOverviewEnvelopeDto })
  async getPayday(
    @Req() request: FinanceRequest,
    @Query() query: PaydayQueryDto,
  ): Promise<PaydayOverviewEnvelopeDto> {
    return {
      data: await this.finance.getPayday(actorOf(request), query),
    };
  }

  @Put('payday')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: PaydayOverviewEnvelopeDto })
  async upsertPaydayPlan(
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: UpsertPaydayPlanDto,
  ): Promise<PaydayOverviewEnvelopeDto> {
    return {
      data: await this.finance.upsertPaydayPlan(
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }

  @Put('payday/cycles/:cycleMonth/items/:itemId')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: PaydayOverviewEnvelopeDto })
  async togglePaydayItem(
    @Param('cycleMonth') cycleMonth: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Req() request: FinanceRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: TogglePaydayItemDto,
  ): Promise<PaydayOverviewEnvelopeDto> {
    return {
      data: await this.finance.togglePaydayItem(
        cycleMonth,
        itemId,
        actorOf(request),
        input,
        requireIdempotencyKey(key),
      ),
    };
  }
}
