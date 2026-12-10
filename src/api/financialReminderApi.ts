import { baseApi } from "./baseQuery";

export type FinancialReminder = {
  id: number;
  name: string;
  amount: string;
  payment_date: string;
  remind_days_before: number;
  reminder_date: string;
  recurrence?: "none" | "daily" | "weekly" | "monthly";
  status: "pending" | "completed";
  /** Computed by the backend relative to the server's local date. */
  is_overdue: boolean;
  days_overdue: number;
  days_until_due: number;
  created_at: string;
  updated_at: string;
};

export type PaginatedFinancialReminders = {
  count: number;
  next: string | null;
  previous: string | null;
  results: FinancialReminder[];
};

export type Recurrence = "none" | "daily" | "weekly" | "monthly";

export type CreateFinancialReminderRequest = {
  name: string;
  amount: string;
  payment_date: string;
  remind_days_before: number;
  recurrence?: Recurrence;
};

export type UpdateFinancialReminderRequest =
  Partial<CreateFinancialReminderRequest>;

/**
 * Response shape shared by the `complete` and `reopen` actions.
 * A recurring reminder that is completed also returns the freshly
 * generated next occurrence.
 */
export type FinancialReminderActionResponse = {
  success: boolean;
  message: string;
  data: FinancialReminder;
  next_occurrence: FinancialReminder | null;
};

export type FinancialReminderSyncResponse = {
  success: boolean;
  server_today: string;
  data: {
    overdue: {
      count: number;
      total: string;
    };
    processed: {
      checked: number;
      sent: number;
      skipped: number;
      errors: number;
    };
  };
};

export type FinancialReminderListParams = {
  page?: number;
  pageSize?: number;
};

const DEFAULT_PAGE_SIZE = 100;

export const financialReminderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFinancialReminders: builder.query<
      PaginatedFinancialReminders,
      FinancialReminderListParams | void
    >({
      query: (params) => ({
        url: "/financial-reminders/",
        params: {
          page: params?.page ?? 1,
          page_size: params?.pageSize ?? DEFAULT_PAGE_SIZE,
        },
      }),

      /**
       * Keep every page in a single cache entry. `merge` appends each new
       * page (deduplicated by id) so the calendar keeps the marks for all
       * loaded reminders instead of only the last page fetched.
       */
      serializeQueryArgs: ({ endpointName }) => endpointName,

      /**
       * Compare page numbers rather than the arg object identity. Without
       * this, a freshly created `{ page }` object on every render would look
       * like a new argument and trigger an endless refetch loop.
       */
      forceRefetch: ({ currentArg, previousArg }) => {
        const currentPage =
          (currentArg as FinancialReminderListParams | void)?.page ?? 1;
        const previousPage =
          (previousArg as FinancialReminderListParams | void)?.page ?? 1;

        return currentPage !== previousPage;
      },

      merge: (currentCache, incoming, { arg }) => {
        const page = (arg as FinancialReminderListParams | void)?.page ?? 1;

        if (page <= 1) {
          return incoming;
        }

        const seen = new Set(currentCache.results.map((item) => item.id));

        return {
          count: incoming.count,
          next: incoming.next,
          previous: incoming.previous,
          results: [
            ...currentCache.results,
            ...incoming.results.filter((item) => !seen.has(item.id)),
          ],
        };
      },

      providesTags: ["FinancialReminder"],
    }),

    getFinancialReminder: builder.query<FinancialReminder, number>({
      query: (id) => `/financial-reminders/${id}/`,
      providesTags: (_result, _error, id) => [
        {
          type: "FinancialReminder",
          id,
        },
      ],
    }),

    createFinancialReminder: builder.mutation<
      FinancialReminder,
      CreateFinancialReminderRequest
    >({
      query: (body) => ({
        url: "/financial-reminders/",
        method: "POST",
        body,
      }),
      invalidatesTags: ["FinancialReminder"],
    }),

    updateFinancialReminder: builder.mutation<
      FinancialReminder,
      {
        id: number;
        data: UpdateFinancialReminderRequest;
      }
    >({
      query: ({ id, data }) => ({
        url: `/financial-reminders/${id}/`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "FinancialReminder",
        {
          type: "FinancialReminder",
          id,
        },
      ],
    }),

    deleteFinancialReminder: builder.mutation<void, number>({
      query: (id) => ({
        url: `/financial-reminders/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: ["FinancialReminder"],
    }),

    completeFinancialReminder: builder.mutation<
      FinancialReminderActionResponse,
      number
    >({
      query: (id) => ({
        url: `/financial-reminders/${id}/complete/`,
        method: "POST",
      }),
      invalidatesTags: ["FinancialReminder"],
    }),

    reopenFinancialReminder: builder.mutation<
      FinancialReminderActionResponse,
      number
    >({
      query: (id) => ({
        url: `/financial-reminders/${id}/reopen/`,
        method: "POST",
      }),
      invalidatesTags: ["FinancialReminder"],
    }),

    /**
     * App-open sync. The backend dedupes per day, so calling this when the
     * app launches only sends the reminders that are due today.
     */
    syncFinancialReminders: builder.mutation<
      FinancialReminderSyncResponse,
      void
    >({
      query: () => ({
        url: "/financial-reminders/sync/",
        method: "POST",
      }),
      invalidatesTags: ["FinancialReminder"],
    }),
  }),

  overrideExisting: false,
});

export const {
  useGetFinancialRemindersQuery,
  useLazyGetFinancialRemindersQuery,
  useGetFinancialReminderQuery,
  useCreateFinancialReminderMutation,
  useUpdateFinancialReminderMutation,
  useDeleteFinancialReminderMutation,
  useCompleteFinancialReminderMutation,
  useReopenFinancialReminderMutation,
  useSyncFinancialRemindersMutation,
} = financialReminderApi;
