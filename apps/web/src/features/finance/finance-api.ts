"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type { components } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { useIdempotencyKeys } from "@/lib/api/idempotency";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  TRANSACTION_PAGE_SIZE,
  type Debt,
  type DebtProjection,
  type FinanceCategory,
  type FinanceSummary,
  type FinanceTransaction,
  type FinancialGoal,
  type KaryaImportItem,
  type PaydayOverview,
  type TogglePaydayItemRequest,
  type TransactionDirection,
  type UpsertPaydayPlanRequest,
} from "./constants";

type CreateTransactionDto = components["schemas"]["CreateTransactionDto"];
type VoidTransactionResult =
  components["schemas"]["VoidTransactionResultDto"];
type CreateDebtDto = components["schemas"]["CreateDebtDto"];
type RecordDebtPaymentDto = components["schemas"]["RecordDebtPaymentDto"];
type DebtPaymentAction = components["schemas"]["DebtPaymentActionResultDto"];
type CreateGoalDto = components["schemas"]["CreateFinancialGoalDto"];
type UpdateGoalDto = components["schemas"]["UpdateFinancialGoalDto"];
type RecordAllocationDto = components["schemas"]["RecordGoalAllocationDto"];
type GoalAllocationAction =
  components["schemas"]["GoalAllocationActionResultDto"];
type ImportKaryaResult = components["schemas"]["ImportKaryaPaymentResultDto"];

export interface TransactionFilters {
  from?: string;
  to?: string;
  direction?: TransactionDirection;
  categoryId?: string;
  includeVoided?: boolean;
}

export interface DebtProjectionInputs {
  monthlyAllocationIdr?: string;
  monthlyIncomeIdr?: string;
  essentialsIdr?: string;
  reserveIdr?: string;
  mandatoryObligationsIdr?: string;
}

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiClientError &&
    [400, 401, 403, 404, 409, 422, 429, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

export function transactionFilterKey(filters: TransactionFilters): string {
  return [
    filters.from ?? "",
    filters.to ?? "",
    filters.direction ?? "all",
    filters.categoryId ?? "all",
    filters.includeVoided ? "voided" : "active",
  ].join(":");
}

function projectionInputKey(inputs: DebtProjectionInputs): string {
  return [
    inputs.monthlyAllocationIdr ?? "",
    inputs.monthlyIncomeIdr ?? "",
    inputs.essentialsIdr ?? "",
    inputs.reserveIdr ?? "",
    inputs.mandatoryObligationsIdr ?? "",
  ].join(":");
}

/** Every finance mutation touches the summary, so invalidate the whole area. */
function invalidateFinance(
  queryClient: QueryClient,
  userId: string | null,
): Promise<unknown> {
  if (!userId) return Promise.resolve();
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["user", userId, "finance"] }),
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(userId) }),
  ]);
}

export function useFinanceCategories(
  userId: string | null,
  direction: TransactionDirection | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.financeCategories(
      userId ?? "anonymous",
      direction ?? "all",
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (direction) params.set("direction", direction);
      const qs = params.toString();
      const response = await apiRequest<FinanceCategory[]>(
        `/finance/categories${qs ? `?${qs}` : ""}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useFinanceTransactions(
  userId: string | null,
  filters: TransactionFilters,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.financeTransactions(
      userId ?? "anonymous",
      transactionFilterKey(filters),
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(TRANSACTION_PAGE_SIZE),
      });
      if (filters.from) params.set("from", filters.from);
      if (filters.to) params.set("to", filters.to);
      if (filters.direction) params.set("direction", filters.direction);
      if (filters.categoryId) params.set("categoryId", filters.categoryId);
      if (filters.includeVoided) params.set("includeVoided", "true");
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<FinanceTransaction[]>(
        `/finance/transactions?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return {
        items: response.data,
        nextCursor: response.meta?.nextCursor ?? null,
      };
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useFinanceSummary(
  userId: string | null,
  period: { from: string; to: string },
  enabled = true,
) {
  const periodKey = `${period.from}:${period.to}`;
  return useQuery({
    queryKey: queryKeys.financeSummary(userId ?? "anonymous", periodKey),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const params = new URLSearchParams({
        from: period.from,
        to: period.to,
      });
      const response = await apiRequest<FinanceSummary>(
        `/finance/summary?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useCreateTransaction(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: CreateTransactionDto) => {
      const response = await apiRequest<FinanceTransaction>(
        "/finance/transactions",
        {
          method: "POST",
          body: payload,
          idempotencyKey: keys.keyFor(JSON.stringify(payload)),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface VoidTransactionVars {
  id: string;
  reason: string;
  replacement?: CreateTransactionDto;
}

export function useVoidTransaction(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ id, reason, replacement }: VoidTransactionVars) => {
      const body = replacement ? { reason, replacement } : { reason };
      const response = await apiRequest<VoidTransactionResult>(
        `/finance/transactions/${encodeURIComponent(id)}/void`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify({ id, body })),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export function useFinanceDebts(
  userId: string | null,
  status: Debt["status"] | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.financeDebts(userId ?? "anonymous", status ?? "all"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      const qs = params.toString();
      const response = await apiRequest<Debt[]>(
        `/finance/debts${qs ? `?${qs}` : ""}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useCreateDebt(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: CreateDebtDto) => {
      const response = await apiRequest<Debt>("/finance/debts", {
        method: "POST",
        body: payload,
        idempotencyKey: keys.keyFor(JSON.stringify(payload)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface RecordDebtPaymentVars {
  debtId: string;
  payload: RecordDebtPaymentDto;
}

export function useRecordDebtPayment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ debtId, payload }: RecordDebtPaymentVars) => {
      const response = await apiRequest<DebtPaymentAction>(
        `/finance/debts/${encodeURIComponent(debtId)}/payments`,
        {
          method: "POST",
          body: payload,
          idempotencyKey: keys.keyFor(JSON.stringify({ debtId, payload })),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface VoidDebtPaymentVars {
  debtId: string;
  paymentId: string;
  reason: string;
}

export function useVoidDebtPayment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ debtId, paymentId, reason }: VoidDebtPaymentVars) => {
      const response = await apiRequest<DebtPaymentAction>(
        `/finance/debts/${encodeURIComponent(debtId)}/payments/${encodeURIComponent(
          paymentId,
        )}/void`,
        {
          method: "POST",
          body: { reason },
          idempotencyKey: keys.keyFor(
            JSON.stringify({ debtId, paymentId, reason }),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export function useDebtProjection(
  userId: string | null,
  debtId: string,
  inputs: DebtProjectionInputs,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.financeDebtProjection(
      userId ?? "anonymous",
      debtId,
      projectionInputKey(inputs),
    ),
    enabled: Boolean(userId) && Boolean(debtId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (inputs.monthlyAllocationIdr)
        params.set("monthlyAllocationIdr", inputs.monthlyAllocationIdr);
      if (inputs.monthlyIncomeIdr)
        params.set("monthlyIncomeIdr", inputs.monthlyIncomeIdr);
      if (inputs.essentialsIdr) params.set("essentialsIdr", inputs.essentialsIdr);
      if (inputs.reserveIdr) params.set("reserveIdr", inputs.reserveIdr);
      if (inputs.mandatoryObligationsIdr)
        params.set("mandatoryObligationsIdr", inputs.mandatoryObligationsIdr);
      const qs = params.toString();
      const response = await apiRequest<DebtProjection>(
        `/finance/debts/${encodeURIComponent(debtId)}/projection${
          qs ? `?${qs}` : ""
        }`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useFinanceGoals(
  userId: string | null,
  status: FinancialGoal["status"] | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.financeGoals(userId ?? "anonymous", status ?? "all"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      const qs = params.toString();
      const response = await apiRequest<FinancialGoal[]>(
        `/finance/goals${qs ? `?${qs}` : ""}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useCreateGoal(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: CreateGoalDto) => {
      const response = await apiRequest<FinancialGoal>("/finance/goals", {
        method: "POST",
        body: payload,
        idempotencyKey: keys.keyFor(JSON.stringify(payload)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface UpdateGoalVars {
  goalId: string;
  payload: UpdateGoalDto;
}

export function useUpdateGoal(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ goalId, payload }: UpdateGoalVars) => {
      const response = await apiRequest<FinancialGoal>(
        `/finance/goals/${encodeURIComponent(goalId)}`,
        {
          method: "PATCH",
          body: payload,
          idempotencyKey: keys.keyFor(JSON.stringify({ goalId, payload })),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface RecordAllocationVars {
  goalId: string;
  payload: RecordAllocationDto;
}

export function useRecordGoalAllocation(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ goalId, payload }: RecordAllocationVars) => {
      const response = await apiRequest<GoalAllocationAction>(
        `/finance/goals/${encodeURIComponent(goalId)}/allocations`,
        {
          method: "POST",
          body: payload,
          idempotencyKey: keys.keyFor(JSON.stringify({ goalId, payload })),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface VoidAllocationVars {
  goalId: string;
  allocationId: string;
  reason: string;
}

export function useVoidGoalAllocation(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({
      goalId,
      allocationId,
      reason,
    }: VoidAllocationVars) => {
      const response = await apiRequest<GoalAllocationAction>(
        `/finance/goals/${encodeURIComponent(
          goalId,
        )}/allocations/${encodeURIComponent(allocationId)}/void`,
        {
          method: "POST",
          body: { reason },
          idempotencyKey: keys.keyFor(
            JSON.stringify({ goalId, allocationId, reason }),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export function useKaryaImports(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.financeKaryaImports(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<KaryaImportItem[]>(
        "/finance/import-karya",
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export interface ImportKaryaVars {
  paymentId: string;
  occurredOn?: string;
}

export function useImportKaryaPayment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ paymentId, occurredOn }: ImportKaryaVars) => {
      const body = occurredOn
        ? { confirmImport: true, occurredOn }
        : { confirmImport: true };
      const response = await apiRequest<ImportKaryaResult>(
        `/finance/import-karya/${encodeURIComponent(paymentId)}`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify({ paymentId, body })),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export function usePaydayOverview(
  userId: string | null,
  cycleMonth?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.financePayday(userId ?? "anonymous", cycleMonth),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (cycleMonth) params.set("cycleMonth", cycleMonth);
      const query = params.toString();
      const response = await apiRequest<PaydayOverview>(
        `/finance/payday${query ? `?${query}` : ""}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useUpsertPaydayPlan(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: UpsertPaydayPlanRequest) => {
      const response = await apiRequest<PaydayOverview>("/finance/payday", {
        method: "PUT",
        body: input,
        idempotencyKey: keys.keyFor(JSON.stringify(input)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateFinance(queryClient, userId);
    },
  });
}

export interface TogglePaydayItemVars {
  cycleMonth: string;
  itemId: string;
  body: TogglePaydayItemRequest;
}

export function useTogglePaydayItem(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ cycleMonth, itemId, body }: TogglePaydayItemVars) => {
      const response = await apiRequest<PaydayOverview>(
        `/finance/payday/cycles/${encodeURIComponent(cycleMonth)}/items/${encodeURIComponent(itemId)}`,
        {
          method: "PUT",
          body,
          idempotencyKey: keys.keyFor(
            JSON.stringify({ cycleMonth, itemId, body }),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      if (!userId) return;
      await queryClient.invalidateQueries({
        queryKey: ["user", userId, "finance", "payday"],
      });
    },
  });
}

/** Copy for a rejected finance read or write, mapped from the API envelope. */
export function financeErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 403) {
      return "Fitur Keuangan belum aktif untuk akun ini. Pastikan profil aktif dan persetujuan dasar sudah selesai.";
    }
    if (error.status === 404) {
      return "Data tidak ditemukan atau bukan milikmu.";
    }
    if (error.status === 409) {
      return "Data berubah di tempat lain. Muat ulang lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Ada nilai yang tidak valid. Periksa nominal, tanggal, dan kategori.";
    }
    if (error.status === 429) {
      return "Terlalu banyak percobaan berturut-turut. Tunggu sejenak lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan Keuangan sedang tidak tersedia. Coba lagi sebentar.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}
