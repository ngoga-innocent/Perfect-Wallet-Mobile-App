import { baseApi } from "./baseQuery";
import type { PaginatedResponse, Transaction } from "./transactionApi";

export interface Business {
  id: number;
  name: string;
  description: string;
  industry: string;
  currency: string;
  is_active: boolean;
  balance: string;
  transaction_count: number;
  created_at: string;
  updated_at: string;
}

export interface BusinessQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  is_active?: boolean;
  ordering?: string;
}

export interface CreateBusinessRequest {
  name: string;
  description?: string;
  industry?: string;
  currency?: string;
}

export type UpdateBusinessRequest = Partial<CreateBusinessRequest> & {
  is_active?: boolean;
};

export interface BusinessTransactionQuery {
  page?: number;
  page_size?: number;
  transaction_type?: "income" | "expense";
  search?: string;
  date_from?: string;
  date_to?: string;
  account?: number;
  ordering?: string;
}

export interface BusinessCategoryTotal {
  category_id: number | null;
  name: string;
  transaction_type: "income" | "expense";
  total: string;
  count: number;
}

export interface BusinessMonthlyTotal {
  month: string;
  income: string;
  expenses: string;
  net: string;
}

export interface BusinessPerformance {
  business: {
    id: number;
    name: string;
    currency: string;
  };
  date_from: string | null;
  date_to: string | null;
  currency: string;
  income: string;
  expenses: string;
  net: string;
  transaction_count: number;
  by_category: BusinessCategoryTotal[];
  monthly: BusinessMonthlyTotal[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, unknown>;
  meta: Record<string, unknown>;
}

export const DEFAULT_BUSINESS_PAGE_SIZE = 100;

export const businessApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBusinesses: builder.query<
      PaginatedResponse<Business>,
      BusinessQueryParams | undefined
    >({
      query: (params) => ({
        url: "/businesses/",
        method: "GET",
        params: {
          page_size: DEFAULT_BUSINESS_PAGE_SIZE,
          ordering: "name",
          ...(params ?? {}),
        },
      }),

      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({
                type: "Business" as const,
                id,
              })),
              {
                type: "Business" as const,
                id: "LIST",
              },
            ]
          : [
              {
                type: "Business" as const,
                id: "LIST",
              },
            ],
    }),

    getBusiness: builder.query<Business, number>({
      query: (id) => `/businesses/${id}/`,

      providesTags: (_result, _error, id) => [
        {
          type: "Business",
          id,
        },
      ],
    }),

    createBusiness: builder.mutation<Business, CreateBusinessRequest>({
      query: (body) => ({
        url: "/businesses/",
        method: "POST",
        body,
      }),

      invalidatesTags: [
        {
          type: "Business",
          id: "LIST",
        },
      ],
    }),

    updateBusiness: builder.mutation<
      Business,
      {
        id: number;
        data: UpdateBusinessRequest;
      }
    >({
      query: ({ id, data }) => ({
        url: `/businesses/${id}/`,
        method: "PATCH",
        body: data,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: "Business",
          id,
        },
        {
          type: "Business",
          id: "LIST",
        },
      ],
    }),

    // The API treats DELETE as an archive (deactivate), never removes the
    // business or its transactions.
    deactivateBusiness: builder.mutation<void, number>({
      query: (id) => ({
        url: `/businesses/${id}/`,
        method: "DELETE",
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: "Business",
          id,
        },
        {
          type: "Business",
          id: "LIST",
        },
      ],
    }),

    getBusinessTransactions: builder.query<
      PaginatedResponse<Transaction>,
      { id: number; params?: BusinessTransactionQuery }
    >({
      query: ({ id, params }) => ({
        url: `/businesses/${id}/transactions/`,
        method: "GET",
        params: params ?? {},
      }),

      providesTags: (_result, _error, { id }) => [
        {
          type: "Business",
          id,
        },
        {
          type: "Transaction",
          id: "LIST",
        },
      ],
    }),

    getBusinessPerformance: builder.query<
      ApiEnvelope<BusinessPerformance>,
      number
    >({
      query: (id) => ({
        url: `/businesses/${id}/performance/`,
        method: "GET",
      }),

      providesTags: (_result, _error, id) => [
        {
          type: "Business",
          id,
        },
      ],
    }),
  }),

  overrideExisting: false,
});

export const {
  useGetBusinessesQuery,
  useGetBusinessQuery,
  useCreateBusinessMutation,
  useUpdateBusinessMutation,
  useDeactivateBusinessMutation,
  useGetBusinessTransactionsQuery,
  useGetBusinessPerformanceQuery,
} = businessApi;
