// src/api/transactionApi.ts

import { baseApi } from "./baseQuery";

export type TransactionType = "income" | "expense" | "transfer" | "loan";

export interface Transaction {
  id: number;

  account: number;
  account_name: string;

  destination_account: number | null;
  destination_account_name: string | null;

  transaction_type?: TransactionType;

  amount: string;
  fee: string;

  category: string;
  category_id: number | null;

  business: number | null;
  business_name: string | null;

  description: string;

  transaction_date: string;

  created_at: string;
  updated_at: string;
}
export interface TransactionStats {
  data: {
    total: number;
    income: number;
    expense: number;
    transfer: number;
  };
}
export interface CreateTransactionRequest {
  account: number;
  destination_account?: number | null;
  transaction_type: TransactionType;
  amount: string;
  fee?: string;
  category?: string;
  category_id?: number | null;
  business?: number | null;
  description?: string;
  transaction_date: string;
}

export type UpdateTransactionRequest = Partial<CreateTransactionRequest>;

export interface TransactionQueryParams {
  account?: number;
  destination_account?: number;
  transaction_type?: TransactionType;
  category?: string;
  category_id?: number;
  business?: number;
  start_date?: string;
  end_date?: string;
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}
export interface AccountTransactionsQuery {
  accountId: number;
  page?: number;
  transaction_type?: "income" | "expense" | "transfer";
  search?: string;
  ordering?: string;
}
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
// export type TransactionType = "income" | "expense" | "transfer";

export interface TransactionFilters {
  page?: number;
  page_size?: number;

  transaction_type?: TransactionType;

  account?: number;
  destination_account?: number;

  category?: string;
  category_id?: number;

  business?: number;

  search?: string;

  date_from?: string;
  date_to?: string;

  min_amount?: number;
  max_amount?: number;

  ordering?: string;
}

export const transactionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<
      PaginatedResponse<Transaction>,
      TransactionQueryParams | undefined
    >({
      query: (params) => ({
        url: "/transactions/",
        method: "GET",
        params: {
          page: 1,
          ...(params ?? {}),
        },
      }),

      /*
       * Keep `page` out of the cache key so every page of the same
       * filter/search/sort shares one cache entry. Moving between pages
       * then appends to the list instead of replacing it.
       */
      serializeQueryArgs: ({ queryArgs }) => ({
        account: queryArgs?.account,
        destination_account: queryArgs?.destination_account,
        transaction_type: queryArgs?.transaction_type,
        category: queryArgs?.category,
        category_id: queryArgs?.category_id,
        business: queryArgs?.business,
        start_date: queryArgs?.start_date,
        end_date: queryArgs?.end_date,
        search: queryArgs?.search,
        ordering: queryArgs?.ordering,
        page_size: queryArgs?.page_size,
      }),

      merge: (currentCache, newItems, { arg }) => {
        if (!arg?.page || arg.page === 1) {
          currentCache.results = newItems.results;
        } else {
          const existingIds = new Set(
            currentCache.results.map((transaction) => transaction.id),
          );

          currentCache.results.push(
            ...newItems.results.filter(
              (transaction) => !existingIds.has(transaction.id),
            ),
          );
        }

        currentCache.count = newItems.count;
        currentCache.next = newItems.next;
        currentCache.previous = newItems.previous;
      },

      forceRefetch: ({ currentArg, previousArg }) =>
        currentArg?.page !== previousArg?.page,

      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({
                type: "Transaction" as const,
                id,
              })),
              {
                type: "Transaction" as const,
                id: "LIST",
              },
            ]
          : [
              {
                type: "Transaction" as const,
                id: "LIST",
              },
            ],
    }),

    getTransaction: builder.query<Transaction, number>({
      query: (id) => `/transactions/${id}/`,

      providesTags: (_result, _error, id) => [
        {
          type: "Transaction",
          id,
        },
      ],
    }),

    createTransaction: builder.mutation<Transaction, CreateTransactionRequest>({
      query: (body) => ({
        url: "/transactions/",
        method: "POST",
        body,
      }),

      invalidatesTags: ["Accounts", "Transaction", "Business", "Dashboard"],
    }),

    updateTransaction: builder.mutation<
      Transaction,
      {
        id: number;
        data: UpdateTransactionRequest;
      }
    >({
      query: ({ id, data }) => ({
        url: `/transactions/${id}/`,
        method: "PATCH",
        body: data,
      }),

      invalidatesTags: ["Accounts", "Transaction", "Business", "Dashboard"],
    }),

    deleteTransaction: builder.mutation<void, number>({
      query: (id) => ({
        url: `/transactions/${id}/`,
        method: "DELETE",
      }),

      invalidatesTags: ["Accounts", "Transaction", "Business", "Dashboard"],
    }),
    getTransactionStats: builder.query<
      TransactionStats,
      {
        search?: string;
      }
    >({
      query: (params) => ({
        url: "/transactions/stats/",
        method: "GET",
        params,
      }),
    }),
    getAccountTransactions: builder.query<
      PaginatedResponse<Transaction>,
      AccountTransactionsQuery
    >({
      query: ({ accountId, page = 1, transaction_type, search, ordering }) => ({
        url: `/transactions/account/${accountId}/`,
        method: "GET",
        params: {
          page,
          transaction_type,
          search,
          ordering,
        },
      }),

      /*
       * All pages of the same account/filter share one cache entry so that
       * newly fetched pages can be appended to the transactions already shown.
       */
      serializeQueryArgs: ({ queryArgs }) => ({
        accountId: queryArgs.accountId,
        transaction_type: queryArgs.transaction_type,
        search: queryArgs.search,
        ordering: queryArgs.ordering,
      }),

      merge: (currentCache, newItems, { arg }) => {
        if (!arg.page || arg.page === 1) {
          currentCache.results = newItems.results;
        } else {
          const existingIds = new Set(
            currentCache.results.map((transaction) => transaction.id),
          );

          currentCache.results.push(
            ...newItems.results.filter(
              (transaction) => !existingIds.has(transaction.id),
            ),
          );
        }

        currentCache.count = newItems.count;
        currentCache.next = newItems.next;
        currentCache.previous = newItems.previous;
      },

      forceRefetch: ({ currentArg, previousArg }) =>
        currentArg?.page !== previousArg?.page,
    }),
  }),
});

export const {
  useGetTransactionsQuery,
  useGetAccountTransactionsQuery,
  useGetTransactionQuery,
  useGetTransactionStatsQuery,
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
} = transactionApi;
