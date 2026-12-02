"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";
import { weddingKeys } from "./weddings";

export const budgetKeys = {
  summary: (id: string) => ["wedding", id, "budget", "summary"] as const,
  categories: (id: string) => ["wedding", id, "budget", "categories"] as const,
  expenses: (id: string) => ["wedding", id, "budget", "expenses"] as const,
};

/** Budjetdagi har oʻzgarish xulosa, roʻyxat va bosh sahifadagi pul kartasiga taʼsir qiladi */
function refreshBudget(queryClient: QueryClient, weddingId: string) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: ["wedding", weddingId, "budget"],
    }),
    queryClient.invalidateQueries({
      queryKey: weddingKeys.dashboard(weddingId),
    }),
  ]);
}

const path = (weddingId: string) => ({
  params: { path: { wedding_id: weddingId } },
});

export function useBudgetSummary(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: budgetKeys.summary(weddingId),
    queryFn: () =>
      unwrap(
        api.GET(
          "/api/v1/weddings/{wedding_id}/budget/summary",
          path(weddingId),
        ),
      ),
    enabled: session === "authenticated",
  });
}

export function useBudgetCategories(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: budgetKeys.categories(weddingId),
    queryFn: () =>
      unwrap(
        api.GET(
          "/api/v1/weddings/{wedding_id}/budget/categories",
          path(weddingId),
        ),
      ),
    enabled: session === "authenticated",
  });
}

export function useExpenses(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: budgetKeys.expenses(weddingId),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/weddings/{wedding_id}/expenses", path(weddingId)),
      ),
    enabled: session === "authenticated",
  });
}

export function useSaveCategory(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["CategoryIn"] }) =>
      id
        ? unwrap(
            api.PATCH(
              "/api/v1/weddings/{wedding_id}/budget/categories/{category_id}",
              {
                params: { path: { wedding_id: weddingId, category_id: id } },
                body,
              },
            ),
          )
        : unwrap(
            api.POST("/api/v1/weddings/{wedding_id}/budget/categories", {
              ...path(weddingId),
              body,
            }),
          ),
    onSuccess: () => refreshBudget(queryClient, weddingId),
  });
}

export function useDeleteCategory(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE(
          "/api/v1/weddings/{wedding_id}/budget/categories/{category_id}",
          {
            params: { path: { wedding_id: weddingId, category_id: id } },
          },
        ),
      ),
    onSuccess: () => refreshBudget(queryClient, weddingId),
  });
}

export function useSaveExpense(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["ExpenseIn"] }) =>
      id
        ? unwrap(
            api.PATCH("/api/v1/weddings/{wedding_id}/expenses/{expense_id}", {
              params: { path: { wedding_id: weddingId, expense_id: id } },
              body,
            }),
          )
        : unwrap(
            api.POST("/api/v1/weddings/{wedding_id}/expenses", {
              ...path(weddingId),
              body,
            }),
          ),
    onSuccess: () => refreshBudget(queryClient, weddingId),
  });
}

export function useDeleteExpense(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/expenses/{expense_id}", {
          params: { path: { wedding_id: weddingId, expense_id: id } },
        }),
      ),
    onSuccess: () => refreshBudget(queryClient, weddingId),
  });
}

export function useAddPayment(weddingId: string, expenseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["PaymentIn"]) =>
      unwrap(
        api.POST(
          "/api/v1/weddings/{wedding_id}/expenses/{expense_id}/payments",
          {
            params: { path: { wedding_id: weddingId, expense_id: expenseId } },
            body,
          },
        ),
      ),
    onSuccess: () => refreshBudget(queryClient, weddingId),
  });
}

export function useDeletePayment(weddingId: string, expenseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      unwrap(
        api.DELETE(
          "/api/v1/weddings/{wedding_id}/expenses/{expense_id}/payments/{payment_id}",
          {
            params: {
              path: {
                wedding_id: weddingId,
                expense_id: expenseId,
                payment_id: paymentId,
              },
            },
          },
        ),
      ),
    onSuccess: () => refreshBudget(queryClient, weddingId),
  });
}
