import { baseApi } from "./baseQuery";

export type CategoryTransactionType = "income" | "expense" | "both";

export interface Category {
  id: number;
  name: string;
  default_description: string;
  transaction_type: CategoryTransactionType;
  icon: string;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaginatedCategories {
  count: number;
  next: string | null;
  previous: string | null;
  results: Category[];
}

export interface CategoryQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  transaction_type?: CategoryTransactionType;
  is_active?: boolean;
  ordering?: string;
}

export interface CreateCategoryRequest {
  name: string;
  default_description?: string;
  transaction_type?: CategoryTransactionType;
  icon?: string;
  color?: string;
}

export type UpdateCategoryRequest = Partial<CreateCategoryRequest> & {
  is_active?: boolean;
};

export const DEFAULT_CATEGORY_PAGE_SIZE = 100;

export const categoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query<
      PaginatedCategories,
      CategoryQueryParams | undefined
    >({
      query: (params) => ({
        url: "/categories/",
        method: "GET",
        params: {
          page_size: DEFAULT_CATEGORY_PAGE_SIZE,
          ordering: "name",
          ...(params ?? {}),
        },
      }),

      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({
                type: "Category" as const,
                id,
              })),
              {
                type: "Category" as const,
                id: "LIST",
              },
            ]
          : [
              {
                type: "Category" as const,
                id: "LIST",
              },
            ],
    }),

    getCategory: builder.query<Category, number>({
      query: (id) => `/categories/${id}/`,

      providesTags: (_result, _error, id) => [
        {
          type: "Category",
          id,
        },
      ],
    }),

    createCategory: builder.mutation<Category, CreateCategoryRequest>({
      query: (body) => ({
        url: "/categories/",
        method: "POST",
        body,
      }),

      invalidatesTags: [
        {
          type: "Category",
          id: "LIST",
        },
      ],
    }),

    updateCategory: builder.mutation<
      Category,
      {
        id: number;
        data: UpdateCategoryRequest;
      }
    >({
      query: ({ id, data }) => ({
        url: `/categories/${id}/`,
        method: "PATCH",
        body: data,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: "Category",
          id,
        },
        {
          type: "Category",
          id: "LIST",
        },
      ],
    }),

    // The API treats DELETE as an archive (soft deactivate).
    deactivateCategory: builder.mutation<void, number>({
      query: (id) => ({
        url: `/categories/${id}/`,
        method: "DELETE",
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: "Category",
          id,
        },
        {
          type: "Category",
          id: "LIST",
        },
      ],
    }),
  }),

  overrideExisting: false,
});

export const {
  useGetCategoriesQuery,
  useGetCategoryQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeactivateCategoryMutation,
} = categoryApi;
