import { apiSlice } from '../../app/apiSlice';

export const purchaseApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSupplier: builder.query({
      query: (id) => `/purchases/suppliers/${id}`,
      providesTags: (result, error, id) => [{ type: 'Supplier', id }, 'Supplier'],
    }),

    getSupplierLedger: builder.query({
      query: (id) => `/purchases/suppliers/${id}/ledger`,
      providesTags: (result, error, id) => [{ type: 'Supplier', id: `${id}-ledger` }],
    }),

    getSupplierOutstanding: builder.query({
      query: (id) => `/purchases/suppliers/${id}/outstanding`,
      providesTags: (result, error, id) => [{ type: 'Supplier', id: `${id}-outstanding` }],
    }),

    getSupplierPayments: builder.query({
      query: (params = {}) => ({ url: '/purchases/payments', params }),
      providesTags: ['SupplierPayment'],
    }),

    createSupplierPayment: builder.mutation({
      query: (body) => ({ url: '/purchases/payments', method: 'POST', body }),
      invalidatesTags: ['Supplier', 'PurchaseOrder', 'SupplierPayment'],
    }),

    updateSupplierPayment: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/purchases/payments/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, { id }) => [{ type: 'SupplierPayment', id }, 'SupplierPayment', 'Supplier'],
    }),

    deleteSupplierPayment: builder.mutation({
      query: (id) => ({ url: `/purchases/payments/${id}`, method: 'DELETE' }),
      invalidatesTags: ['SupplierPayment', 'Supplier'],
    }),

    getSuppliers: builder.query({
      query: (params = {}) => ({ url: '/purchases/suppliers', params }),
      providesTags: ['Supplier'],
    }),

    createSupplier: builder.mutation({
      query: (body) => ({ url: '/purchases/suppliers', method: 'POST', body }),
      invalidatesTags: ['Supplier'],
    }),

    updateSupplier: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/purchases/suppliers/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Supplier', id }, 'Supplier'],
    }),

    deleteSupplier: builder.mutation({
      query: (id) => ({ url: `/purchases/suppliers/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Supplier'],
    }),

    getPurchaseOrders: builder.query({
      query: (params = {}) => ({ url: '/purchases/orders', params }),
      providesTags: ['PurchaseOrder'],
    }),

    getPurchaseOrder: builder.query({
      query: (id) => `/purchases/orders/${id}`,
      providesTags: (result, error, id) => [{ type: 'PurchaseOrder', id }, 'PurchaseOrder'],
    }),

    createPurchaseOrder: builder.mutation({
      query: (body) => ({ url: '/purchases/orders', method: 'POST', body }),
      invalidatesTags: ['PurchaseOrder'],
    }),

    updatePurchaseOrder: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/purchases/orders/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, { id }) => [{ type: 'PurchaseOrder', id }, 'PurchaseOrder'],
    }),

    receivePurchaseOrder: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/purchases/orders/${id}/receive`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'PurchaseOrder', id },
        'PurchaseOrder',
        'RawMaterial',
        'Supplier',
      ],
    }),
  }),
});

export const {
  useGetSuppliersQuery,
  useGetSupplierQuery,
  useGetSupplierLedgerQuery,
  useGetSupplierOutstandingQuery,
  useGetSupplierPaymentsQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useCreateSupplierPaymentMutation,
  useUpdateSupplierPaymentMutation,
  useDeleteSupplierPaymentMutation,
  useGetPurchaseOrdersQuery,
  useGetPurchaseOrderQuery,
  useCreatePurchaseOrderMutation,
  useUpdatePurchaseOrderMutation,
  useReceivePurchaseOrderMutation,
} = purchaseApi;

