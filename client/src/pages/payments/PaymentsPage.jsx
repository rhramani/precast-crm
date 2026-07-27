import { useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  useGetPaymentsQuery,
  useCreatePaymentMutation,
  useUpdatePaymentMutation,
  useDeletePaymentMutation,
} from '../../store/api/paymentApi';
import {
  useGetSupplierPaymentsQuery,
  useCreateSupplierPaymentMutation,
  useUpdateSupplierPaymentMutation,
  useDeleteSupplierPaymentMutation,
  useGetSuppliersQuery,
} from '../../store/api/purchaseApi';
import { useGetCustomersQuery } from '../../store/api/customerApi';
import { useGetBranchesQuery } from '../../store/api/branchApi';
import { selectCurrentRole, selectCurrentBranchId } from '../../store/slices/authSlice';
import DataTable from '../../components/ui/DataTable';
import FormDrawer from '../../components/ui/FormDrawer';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ActionsDropdown from '../../components/ui/ActionsDropdown';
import { ClipboardList, History, DollarSign } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050/api/v1';

const PaymentsPage = () => {
  const userRole = useSelector(selectCurrentRole);
  const userBranchId = useSelector(selectCurrentBranchId);

  /* ── Tab Switcher State ── */
  const [activeTab, setActiveTab] = useState('customers'); // 'customers' | 'suppliers'

  /* ────────────────────────────────────────────────────────
     CUSTOMER PAYMENTS STATE
     ──────────────────────────────────────────────────────── */
  const [custPage, setCustPage] = useState(1);
  const [custLimit, setCustLimit] = useState(10);
  const [custSearch, setCustSearch] = useState('');
  const [custSortBy, setCustSortBy] = useState('paymentDate');
  const [custSortOrder, setCustSortOrder] = useState('desc');

  const [filterCustomerId, setFilterCustomerId] = useState('');
  const [filterCustStartDate, setFilterCustStartDate] = useState('');
  const [filterCustEndDate, setFilterCustEndDate] = useState('');

  /* ────────────────────────────────────────────────────────
     SUPPLIER PAYMENTS STATE
     ──────────────────────────────────────────────────────── */
  const [suppPage, setSuppPage] = useState(1);
  const [suppLimit, setSuppLimit] = useState(10);
  const [suppSearch, setSuppSearch] = useState('');
  const [suppSortBy, setSuppSortBy] = useState('paymentDate');
  const [suppSortOrder, setSuppSortOrder] = useState('desc');

  const [filterSupplierId, setFilterSupplierId] = useState('');
  const [filterSuppStartDate, setFilterSuppStartDate] = useState('');
  const [filterSuppEndDate, setFilterSuppEndDate] = useState('');

  /* ────────────────────────────────────────────────────────
     QUERIES
     ──────────────────────────────────────────────────────── */
  // Customer Payments
  const { data: custPaymentsData, isLoading: custLoading } = useGetPaymentsQuery({
    page: custPage,
    limit: custLimit,
    search: custSearch,
    sortBy: custSortBy,
    sortOrder: custSortOrder,
    customerId: filterCustomerId || undefined,
    startDate: filterCustStartDate || undefined,
    endDate: filterCustEndDate || undefined,
  });

  const { data: allCustPaymentsRes } = useGetPaymentsQuery({ limit: 9999 });
  const allCustPayments = allCustPaymentsRes?.data?.payments || [];
  const totalCustReceived = allCustPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

  // Supplier Payments
  const { data: suppPaymentsData, isLoading: suppLoading } = useGetSupplierPaymentsQuery({
    page: suppPage,
    limit: suppLimit,
    search: suppSearch,
    sortBy: suppSortBy,
    sortOrder: suppSortOrder,
    supplierId: filterSupplierId || undefined,
    startDate: filterSuppStartDate || undefined,
    endDate: filterSuppEndDate || undefined,
  });

  const { data: allSuppPaymentsRes } = useGetSupplierPaymentsQuery({ limit: 9999 });
  const allSuppPayments = allSuppPaymentsRes?.data?.payments || [];
  const totalSuppPaid = allSuppPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

  // Metadata dropdowns
  const { data: customersRes } = useGetCustomersQuery({ limit: 500 });
  const customers = customersRes?.data?.customers || [];

  const { data: suppliersRes } = useGetSuppliersQuery({ limit: 500 });
  const suppliers = suppliersRes?.data?.suppliers || [];

  const { data: branchData } = useGetBranchesQuery({ limit: 100 });
  const branches = branchData?.data?.branches || [];

  /* ────────────────────────────────────────────────────────
     MUTATIONS & ACTIONS (CUSTOMERS)
     ──────────────────────────────────────────────────────── */
  const [createCustPayment] = useCreatePaymentMutation();
  const [updateCustPayment] = useUpdatePaymentMutation();
  const [deleteCustPayment] = useDeletePaymentMutation();

  const [custDrawerOpen, setCustDrawerOpen] = useState(false);
  const [custDrawerMode, setCustDrawerMode] = useState('add'); // 'add' | 'edit'
  const [selectedCustPaymentId, setSelectedCustPaymentId] = useState(null);
  const [custConfirmDialog, setCustConfirmDialog] = useState({ isOpen: false, id: null });

  const [custForm, setCustForm] = useState({
    customerId: '',
    amount: '',
    paymentMethod: 'bank_transfer',
    paymentNumber: '',
    paymentDate: '',
    referenceNumber: '',
    remarks: '',
    branchId: '',
  });
  const [custValidationErrors, setCustValidationErrors] = useState({});
  const [custOutstandingInfo, setCustOutstandingInfo] = useState(null);
  const [custOutstandingLoading, setCustOutstandingLoading] = useState(false);

  /* ────────────────────────────────────────────────────────
     MUTATIONS & ACTIONS (SUPPLIERS)
     ──────────────────────────────────────────────────────── */
  const [createSuppPayment] = useCreateSupplierPaymentMutation();
  const [updateSuppPayment] = useUpdateSupplierPaymentMutation();
  const [deleteSuppPayment] = useDeleteSupplierPaymentMutation();

  const [suppDrawerOpen, setSuppDrawerOpen] = useState(false);
  const [suppDrawerMode, setSuppDrawerMode] = useState('add'); // 'add' | 'edit'
  const [selectedSuppPaymentId, setSelectedSuppPaymentId] = useState(null);
  const [suppConfirmDialog, setSuppConfirmDialog] = useState({ isOpen: false, id: null });

  const [suppForm, setSuppForm] = useState({
    supplierId: '',
    amount: '',
    paymentMethod: 'bank_transfer',
    paymentNumber: '',
    paymentDate: '',
    referenceNumber: '',
    remarks: '',
    branchId: '',
  });
  const [suppValidationErrors, setSuppValidationErrors] = useState({});
  const [suppOutstandingInfo, setSuppOutstandingInfo] = useState(null);
  const [suppOutstandingLoading, setSuppOutstandingLoading] = useState(false);

  /* ────────────────────────────────────────────────────────
     HANDLERS (CUSTOMERS)
     ──────────────────────────────────────────────────────── */
  const handleCustCustomerChange = async (customerId) => {
    setCustForm((prev) => ({ ...prev, customerId }));
    if (!customerId) {
      setCustOutstandingInfo(null);
      return;
    }
    setCustOutstandingLoading(true);
    try {
      const response = await fetch(`${API_BASE}/customers/${customerId}/outstanding`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
      });
      const resData = await response.json();
      if (resData.success) {
        setCustOutstandingInfo(resData.data);
      } else {
        setCustOutstandingInfo(null);
      }
    } catch {
      setCustOutstandingInfo(null);
    } finally {
      setCustOutstandingLoading(false);
    }
  };

  const handleOpenAddCust = () => {
    setCustDrawerMode('add');
    setSelectedCustPaymentId(null);
    setCustForm({
      customerId: '',
      amount: '',
      paymentMethod: 'bank_transfer',
      paymentNumber: '',
      paymentDate: new Date().toISOString().split('T')[0],
      referenceNumber: '',
      remarks: '',
      branchId: userRole === 'super_admin' ? '' : userBranchId || '',
    });
    setCustOutstandingInfo(null);
    setCustValidationErrors({});
    setCustDrawerOpen(true);
  };

  const handleOpenEditCust = async (row) => {
    setCustDrawerMode('edit');
    setSelectedCustPaymentId(row._id);
    const customerId = row.customerId?._id || row.customerId || '';
    setCustForm({
      customerId,
      amount: row.amount || '',
      paymentMethod: row.paymentMethod || 'bank_transfer',
      paymentNumber: row.paymentNumber || '',
      paymentDate: row.paymentDate ? new Date(row.paymentDate).toISOString().split('T')[0] : '',
      referenceNumber: row.referenceNumber || '',
      remarks: row.remarks || '',
      branchId: row.branchId || '',
    });
    setCustValidationErrors({});
    setCustDrawerOpen(true);

    if (customerId) {
      setCustOutstandingLoading(true);
      try {
        const response = await fetch(`${API_BASE}/customers/${customerId}/outstanding`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
        });
        const resData = await response.json();
        if (resData.success) {
          setCustOutstandingInfo(resData.data);
        } else {
          setCustOutstandingInfo(null);
        }
      } catch {
        setCustOutstandingInfo(null);
      } finally {
        setCustOutstandingLoading(false);
      }
    }
  };

  const handleCustSubmit = async (e) => {
    e.preventDefault();
    setCustValidationErrors({});
    const errors = {};
    if (!custForm.customerId) errors.customerId = 'Customer is required';
    const amt = Number(custForm.amount);
    if (!custForm.amount || isNaN(amt) || amt <= 0) errors.amount = 'Amount must be a positive number';
    if (userRole === 'super_admin' && !custForm.branchId) errors.branchId = 'Branch assignment is required';
    if (Object.keys(errors).length > 0) {
      setCustValidationErrors(errors);
      return;
    }
    try {
      if (custDrawerMode === 'edit') {
        await updateCustPayment({ id: selectedCustPaymentId, ...custForm }).unwrap();
      } else {
        await createCustPayment(custForm).unwrap();
      }
      setCustDrawerOpen(false);
    } catch (err) {
      setCustValidationErrors({ general: err?.data?.message || 'Payment operation failed.' });
    }
  };

  /* ────────────────────────────────────────────────────────
     HANDLERS (SUPPLIERS)
     ──────────────────────────────────────────────────────── */
  const handleSuppSupplierChange = async (supplierId) => {
    setSuppForm((prev) => ({ ...prev, supplierId }));
    if (!supplierId) {
      setSuppOutstandingInfo(null);
      return;
    }
    setSuppOutstandingLoading(true);
    try {
      const response = await fetch(`${API_BASE}/purchases/suppliers/${supplierId}/outstanding`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
      });
      const resData = await response.json();
      if (resData.success) {
        setSuppOutstandingInfo(resData.data);
      } else {
        setSuppOutstandingInfo(null);
      }
    } catch {
      setSuppOutstandingInfo(null);
    } finally {
      setSuppOutstandingLoading(false);
    }
  };

  const handleOpenAddSupp = () => {
    setSuppDrawerMode('add');
    setSelectedSuppPaymentId(null);
    setSuppForm({
      supplierId: '',
      amount: '',
      paymentMethod: 'bank_transfer',
      paymentNumber: '',
      paymentDate: new Date().toISOString().split('T')[0],
      referenceNumber: '',
      remarks: '',
      branchId: userRole === 'super_admin' ? '' : userBranchId || '',
    });
    setSuppOutstandingInfo(null);
    setSuppValidationErrors({});
    setSuppDrawerOpen(true);
  };

  const handleOpenEditSupp = async (row) => {
    setSuppDrawerMode('edit');
    setSelectedSuppPaymentId(row._id);
    const supplierId = row.supplierId?._id || row.supplierId || '';
    setSuppForm({
      supplierId,
      amount: row.amount || '',
      paymentMethod: row.paymentMethod || 'bank_transfer',
      paymentNumber: row.paymentNumber || '',
      paymentDate: row.paymentDate ? new Date(row.paymentDate).toISOString().split('T')[0] : '',
      referenceNumber: row.referenceNumber || '',
      remarks: row.remarks || '',
      branchId: row.branchId || '',
    });
    setSuppValidationErrors({});
    setSuppDrawerOpen(true);

    if (supplierId) {
      setSuppOutstandingLoading(true);
      try {
        const response = await fetch(`${API_BASE}/purchases/suppliers/${supplierId}/outstanding`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
        });
        const resData = await response.json();
        if (resData.success) {
          setSuppOutstandingInfo(resData.data);
        } else {
          setSuppOutstandingInfo(null);
        }
      } catch {
        setSuppOutstandingInfo(null);
      } finally {
        setSuppOutstandingLoading(false);
      }
    }
  };

  const handleSuppSubmit = async (e) => {
    e.preventDefault();
    setSuppValidationErrors({});
    const errors = {};
    if (!suppForm.supplierId) errors.supplierId = 'Supplier is required';
    const amt = Number(suppForm.amount);
    if (!suppForm.amount || isNaN(amt) || amt <= 0) errors.amount = 'Amount must be a positive number';
    if (userRole === 'super_admin' && !suppForm.branchId) errors.branchId = 'Branch assignment is required';
    if (Object.keys(errors).length > 0) {
      setSuppValidationErrors(errors);
      return;
    }
    try {
      if (suppDrawerMode === 'edit') {
        await updateSuppPayment({ id: selectedSuppPaymentId, ...suppForm }).unwrap();
      } else {
        await createSuppPayment(suppForm).unwrap();
      }
      setSuppDrawerOpen(false);
    } catch (err) {
      setSuppValidationErrors({ general: err?.data?.message || 'Payment operation failed.' });
    }
  };

  /* ────────────────────────────────────────────────────────
     COLUMNS
     ──────────────────────────────────────────────────────── */
  // Customers Columns
  const custColumns = [
    { key: 'paymentNumber', label: 'Voucher Number', sortable: true },
    {
      key: 'customerId',
      label: 'Customer Client',
      render: (val) => (
        <span>
          <strong>{val?.customerName}</strong>
          {val?.companyName && (
            <span style={{ fontSize: '11px', display: 'block', color: 'var(--color-text-secondary)' }}>
              {val.companyName}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'amount',
      label: 'Payment Amount',
      render: (val) => (
        <strong style={{ color: 'var(--color-success)' }}>
          ₹{val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </strong>
      ),
    },
    { key: 'paymentMethod', label: 'Payment Mode', render: (val) => val?.replace('_', ' ').toUpperCase() },
    { key: 'referenceNumber', label: 'Ref/Transaction No.' },
    {
      key: 'paymentDate',
      label: 'Payment Date',
      sortable: true,
      render: (val) => new Date(val).toLocaleDateString('en-IN'),
    },
    { key: 'remarks', label: 'Remarks' },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <ActionsDropdown
          actions={[
            { label: 'Edit', onClick: () => handleOpenEditCust(row) },
            { label: 'Delete', onClick: () => setCustConfirmDialog({ isOpen: true, id: row._id }), type: 'danger' }
          ]}
        />
      ),
    },
  ];

  // Suppliers Columns
  const suppColumns = [
    { key: 'paymentNumber', label: 'Voucher Number', sortable: true },
    {
      key: 'supplierId',
      label: 'Supplier Name',
      render: (val) => (
        <span>
          <strong>{val?.supplierName}</strong>
          {val?.contactPerson && (
            <span style={{ fontSize: '11px', display: 'block', color: 'var(--color-text-secondary)' }}>
              Contact: {val.contactPerson}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'amount',
      label: 'Payment Amount',
      render: (val) => (
        <strong style={{ color: 'var(--color-danger)' }}>
          ₹{val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </strong>
      ),
    },
    { key: 'paymentMethod', label: 'Payment Mode', render: (val) => val?.replace('_', ' ').toUpperCase() },
    { key: 'referenceNumber', label: 'Ref/Transaction No.' },
    {
      key: 'paymentDate',
      label: 'Payment Date',
      sortable: true,
      render: (val) => new Date(val).toLocaleDateString('en-IN'),
    },
    { key: 'remarks', label: 'Remarks' },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <ActionsDropdown
          actions={[
            { label: 'Edit', onClick: () => handleOpenEditSupp(row) },
            { label: 'Delete', onClick: () => setSuppConfirmDialog({ isOpen: true, id: row._id }), type: 'danger' }
          ]}
        />
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Tabs Selector ── */}
      <div className="cd-tabs" style={{ marginBottom: '-4px' }}>
        <button
          className={`cd-tab ${activeTab === 'customers' ? 'cd-tab--active' : ''}`}
          onClick={() => setActiveTab('customers')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <History size={16} /> Customer Payments
        </button>
        <button
          className={`cd-tab ${activeTab === 'suppliers' ? 'cd-tab--active' : ''}`}
          onClick={() => setActiveTab('suppliers')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <History size={16} /> Supplier Payments
        </button>
      </div>

      {activeTab === 'customers' ? (
        <>
          {/* ── CUSTOMERS TAB VIEW ── */}
          {/* ── Summary Cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px', borderLeft: '4px solid var(--color-success)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Amount Received
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-success)' }}>
                ₹{totalCustReceived.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Across all customer receipts</div>
            </div>

            <div style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px', borderLeft: '4px solid var(--color-primary)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Payment Receipts
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-primary)' }}>
                {allCustPayments.length}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Vouchers logged</div>
            </div>

            <div style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px', borderLeft: '4px solid var(--color-info)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Unique Customers
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-info)' }}>
                {new Set(allCustPayments.map((p) => p.customerId?._id || p.customerId)).size}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Paid at least once</div>
            </div>
          </div>

          {/* ── Filter Bar ── */}
          <div style={{
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)', padding: '14px 18px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end',
          }}>
            <div style={{ flex: '0 0 100%', fontSize: 'var(--text-xs)', fontWeight: '600', color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '-4px' }}>
              🔍 Filter Customer Payments
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 200px', minWidth: '180px' }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>Customer</label>
              <select
                className="field-select"
                style={{ padding: '7px 10px', fontSize: 'var(--text-sm)', height: '36px' }}
                value={filterCustomerId}
                onChange={(e) => { setFilterCustomerId(e.target.value); setCustPage(1); }}
              >
                <option value="">All Customers</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>{c.customerName}{c.companyName ? ` — ${c.companyName}` : ''}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 150px', minWidth: '140px' }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>From Date</label>
              <input
                type="date"
                className="field-input"
                style={{ padding: '7px 10px', fontSize: 'var(--text-sm)', height: '36px' }}
                value={filterCustStartDate}
                onChange={(e) => { setFilterCustStartDate(e.target.value); setCustPage(1); }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 150px', minWidth: '140px' }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>To Date</label>
              <input
                type="date"
                className="field-input"
                style={{ padding: '7px 10px', fontSize: 'var(--text-sm)', height: '36px' }}
                value={filterCustEndDate}
                min={filterCustStartDate || undefined}
                onChange={(e) => { setFilterCustEndDate(e.target.value); setCustPage(1); }}
              />
            </div>

            {(filterCustomerId || filterCustStartDate || filterCustEndDate) && (
              <button
                onClick={() => { setFilterCustomerId(''); setFilterCustStartDate(''); setFilterCustEndDate(''); setCustPage(1); }}
                className="btn btn--secondary"
                style={{ height: '36px', alignSelf: 'flex-end', padding: '0 14px', fontSize: 'var(--text-sm)' }}
              >
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Table ── */}
          <DataTable
            title="Customer Payment Receipts"
            columns={custColumns}
            data={custPaymentsData?.data?.payments || []}
            total={custPaymentsData?.meta?.total || 0}
            page={custPage}
            limit={custLimit}
            onPageChange={setCustPage}
            onLimitChange={setCustLimit}
            onSearch={(val) => { setCustSearch(val); setCustPage(1); }}
            onSort={({ sortBy, sortOrder }) => { setCustSortBy(sortBy); setCustSortOrder(sortOrder); }}
            isLoading={custLoading}
            exportable={true}
            actions={
              <button onClick={handleOpenAddCust} className="btn btn--primary">
                + Log Payment Receipt
              </button>
            }
          />
        </>
      ) : (
        <>
          {/* ── SUPPLIERS TAB VIEW ── */}
          {/* ── Summary Cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px', borderLeft: '4px solid var(--color-danger)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Amount Paid
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-danger)' }}>
                ₹{totalSuppPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Across all supplier logs</div>
            </div>

            <div style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px', borderLeft: '4px solid var(--color-primary)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Payments Made
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-primary)' }}>
                {allSuppPayments.length}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Vouchers logged</div>
            </div>

            <div style={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px', borderLeft: '4px solid var(--color-info)',
            }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Unique Suppliers
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-info)' }}>
                {new Set(allSuppPayments.map((p) => p.supplierId?._id || p.supplierId)).size}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Paid at least once</div>
            </div>
          </div>

          {/* ── Filter Bar ── */}
          <div style={{
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)', padding: '14px 18px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end',
          }}>
            <div style={{ flex: '0 0 100%', fontSize: 'var(--text-xs)', fontWeight: '600', color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '-4px' }}>
              🔍 Filter Supplier Payments
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 200px', minWidth: '180px' }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>Supplier</label>
              <select
                className="field-select"
                style={{ padding: '7px 10px', fontSize: 'var(--text-sm)', height: '36px' }}
                value={filterSupplierId}
                onChange={(e) => { setFilterSupplierId(e.target.value); setSuppPage(1); }}
              >
                <option value="">All Suppliers</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.supplierName}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 150px', minWidth: '140px' }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>From Date</label>
              <input
                type="date"
                className="field-input"
                style={{ padding: '7px 10px', fontSize: 'var(--text-sm)', height: '36px' }}
                value={filterSuppStartDate}
                onChange={(e) => { setFilterSuppStartDate(e.target.value); setSuppPage(1); }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 150px', minWidth: '140px' }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>To Date</label>
              <input
                type="date"
                className="field-input"
                style={{ padding: '7px 10px', fontSize: 'var(--text-sm)', height: '36px' }}
                value={filterSuppEndDate}
                min={filterSuppStartDate || undefined}
                onChange={(e) => { setFilterSuppEndDate(e.target.value); setSuppPage(1); }}
              />
            </div>

            {(filterSupplierId || filterSuppStartDate || filterSuppEndDate) && (
              <button
                onClick={() => { setFilterSupplierId(''); setFilterSuppStartDate(''); setFilterSuppEndDate(''); setSuppPage(1); }}
                className="btn btn--secondary"
                style={{ height: '36px', alignSelf: 'flex-end', padding: '0 14px', fontSize: 'var(--text-sm)' }}
              >
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Table ── */}
          <DataTable
            title="Supplier Payments Log"
            columns={suppColumns}
            data={suppPaymentsData?.data?.payments || []}
            total={suppPaymentsData?.meta?.total || 0}
            page={suppPage}
            limit={suppLimit}
            onPageChange={setSuppPage}
            onLimitChange={setSuppLimit}
            onSearch={(val) => { setSuppSearch(val); setSuppPage(1); }}
            onSort={({ sortBy, sortOrder }) => { setSuppSortBy(sortBy); setSuppSortOrder(sortOrder); }}
            isLoading={suppLoading}
            exportable={true}
            actions={
              <button onClick={handleOpenAddSupp} className="btn btn--primary">
                + Log Supplier Payment
              </button>
            }
          />
        </>
      )}

      {/* ── LOG CUSTOMER PAYMENT RECEIPT DRAWER ── */}
      <FormDrawer
        open={custDrawerOpen}
        onClose={() => setCustDrawerOpen(false)}
        title={custDrawerMode === 'edit' ? 'Edit Payment Receipt' : 'Log Payment Receipt'}
        footer={
          <>
            <button onClick={() => setCustDrawerOpen(false)} className="btn btn--secondary">Cancel</button>
            <button onClick={handleCustSubmit} className="btn btn--primary">
              {custDrawerMode === 'edit' ? 'Update' : 'Save'}
            </button>
          </>
        }
      >
        {custValidationErrors.general && (
          <div className="field-error" style={{ display: 'block', marginBottom: 12 }}>{custValidationErrors.general}</div>
        )}

        <div className="field-group">
          <label className="field-label field-label--required">Select Customer</label>
          <select
            className="field-select"
            value={custForm.customerId}
            onChange={(e) => handleCustCustomerChange(e.target.value)}
            disabled={custDrawerMode === 'edit'}
          >
            <option value="">Choose customer...</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>{c.customerName}</option>
            ))}
          </select>
          {custValidationErrors.customerId && <span className="field-error">{custValidationErrors.customerId}</span>}
        </div>

        {custOutstandingLoading && (
          <div style={{ padding: '10px 12px', fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
            Loading customer balance…
          </div>
        )}

        {custOutstandingInfo && !custOutstandingLoading && (
          <div style={{ borderRadius: 'var(--radius-sm)', marginBottom: '16px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            <div style={{ background: 'var(--color-accent)', color: '#fff', padding: '8px 14px', fontSize: 'var(--text-xs)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {custOutstandingInfo.customerName} — Payment Summary
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', background: 'var(--color-border)' }}>
              <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Total Contract</div>
                <div style={{ fontWeight: '600', fontSize: 'var(--text-sm)' }}>
                  ₹{(custOutstandingInfo.totalInvoiced || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Already Received</div>
                <div style={{ fontWeight: '600', fontSize: 'var(--text-sm)', color: 'var(--color-success)' }}>
                  ₹{(custOutstandingInfo.totalPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Pending Balance</div>
                <div style={{ fontWeight: '700', fontSize: 'var(--text-sm)', color: custOutstandingInfo.outstandingAmount > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                  ₹{(custOutstandingInfo.outstandingAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="form-row">
          <div className="field-group">
            <label className="field-label field-label--required">Payment Amount (₹)</label>
            <input
              type="number"
              className="field-input"
              value={custForm.amount}
              onChange={(e) => setCustForm({ ...custForm, amount: e.target.value })}
              placeholder="e.g. 500000"
            />
            {custValidationErrors.amount && <span className="field-error">{custValidationErrors.amount}</span>}
          </div>
          <div className="field-group">
            <label className="field-label">Payment Date</label>
            <input
              type="date"
              className="field-input"
              value={custForm.paymentDate}
              onChange={(e) => setCustForm({ ...custForm, paymentDate: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Payment Mode</label>
            <select
              className="field-select"
              value={custForm.paymentMethod}
              onChange={(e) => setCustForm({ ...custForm, paymentMethod: e.target.value })}
            >
              <option value="bank_transfer">Bank Transfer (NEFT/RTGS/UPI)</option>
              <option value="cheque">Cheque</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Reference Number</label>
            <input
              type="text"
              className="field-input"
              value={custForm.referenceNumber}
              onChange={(e) => setCustForm({ ...custForm, referenceNumber: e.target.value })}
              placeholder="UPI / Bank / Cheque No."
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Voucher Number (Optional)</label>
            <input
              type="text"
              className="field-input"
              value={custForm.paymentNumber}
              onChange={(e) => setCustForm({ ...custForm, paymentNumber: e.target.value })}
              placeholder="Auto-generated if blank"
            />
          </div>
          {userRole === 'super_admin' && (
            <div className="field-group">
              <label className="field-label field-label--required">Branch</label>
              <select
                className="field-select"
                value={custForm.branchId}
                onChange={(e) => setCustForm({ ...custForm, branchId: e.target.value })}
              >
                <option value="">Select Branch...</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>{b.branchName}</option>
                ))}
              </select>
              {custValidationErrors.branchId && <span className="field-error">{custValidationErrors.branchId}</span>}
            </div>
          )}
        </div>

        <div className="field-group">
          <label className="field-label">Remarks / Notes</label>
          <textarea
            className="field-textarea"
            value={custForm.remarks}
            onChange={(e) => setCustForm({ ...custForm, remarks: e.target.value })}
            placeholder="Add payment notes..."
            rows={3}
          />
        </div>
      </FormDrawer>

      {/* ── LOG SUPPLIER PAYMENT DRAWER ── */}
      <FormDrawer
        open={suppDrawerOpen}
        onClose={() => setSuppDrawerOpen(false)}
        title={suppDrawerMode === 'edit' ? 'Edit Supplier Payment' : 'Log Supplier Payment'}
        footer={
          <>
            <button onClick={() => setSuppDrawerOpen(false)} className="btn btn--secondary">Cancel</button>
            <button onClick={handleSuppSubmit} className="btn btn--primary">
              {suppDrawerMode === 'edit' ? 'Update' : 'Save'}
            </button>
          </>
        }
      >
        {suppValidationErrors.general && (
          <div className="field-error" style={{ display: 'block', marginBottom: 12 }}>{suppValidationErrors.general}</div>
        )}

        <div className="field-group">
          <label className="field-label field-label--required">Select Supplier</label>
          <select
            className="field-select"
            value={suppForm.supplierId}
            onChange={(e) => handleSuppSupplierChange(e.target.value)}
            disabled={suppDrawerMode === 'edit'}
          >
            <option value="">Choose supplier...</option>
            {suppliers.map((s) => (
              <option key={s._id} value={s._id}>{s.supplierName}</option>
            ))}
          </select>
          {suppValidationErrors.supplierId && <span className="field-error">{suppValidationErrors.supplierId}</span>}
        </div>

        {suppOutstandingLoading && (
          <div style={{ padding: '10px 12px', fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
            Loading supplier balance…
          </div>
        )}

        {suppOutstandingInfo && !suppOutstandingLoading && (
          <div style={{ borderRadius: 'var(--radius-sm)', marginBottom: '16px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            <div style={{ background: 'var(--color-danger)', color: '#fff', padding: '8px 14px', fontSize: 'var(--text-xs)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {suppOutstandingInfo.supplierName} — Payment Summary
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', background: 'var(--color-border)' }}>
              <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Total Purchased</div>
                <div style={{ fontWeight: '600', fontSize: 'var(--text-sm)' }}>
                  ₹{(suppOutstandingInfo.totalPurchased || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Already Paid</div>
                <div style={{ fontWeight: '600', fontSize: 'var(--text-sm)', color: 'var(--color-success)' }}>
                  ₹{(suppOutstandingInfo.totalPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Pending Balance</div>
                <div style={{ fontWeight: '700', fontSize: 'var(--text-sm)', color: suppOutstandingInfo.pendingPayment > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                  ₹{(suppOutstandingInfo.pendingPayment || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="form-row">
          <div className="field-group">
            <label className="field-label field-label--required">Payment Amount (₹)</label>
            <input
              type="number"
              className="field-input"
              value={suppForm.amount}
              onChange={(e) => setSuppForm({ ...suppForm, amount: e.target.value })}
              placeholder="e.g. 50000"
            />
            {suppValidationErrors.amount && <span className="field-error">{suppValidationErrors.amount}</span>}
          </div>
          <div className="field-group">
            <label className="field-label">Payment Date</label>
            <input
              type="date"
              className="field-input"
              value={suppForm.paymentDate}
              onChange={(e) => setSuppForm({ ...suppForm, paymentDate: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Payment Mode</label>
            <select
              className="field-select"
              value={suppForm.paymentMethod}
              onChange={(e) => setSuppForm({ ...suppForm, paymentMethod: e.target.value })}
            >
              <option value="bank_transfer">Bank Transfer (NEFT/RTGS/UPI)</option>
              <option value="cheque">Cheque</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Reference Number</label>
            <input
              type="text"
              className="field-input"
              value={suppForm.referenceNumber}
              onChange={(e) => setSuppForm({ ...suppForm, referenceNumber: e.target.value })}
              placeholder="UTR / Check / Tx No."
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Voucher Number (Optional)</label>
            <input
              type="text"
              className="field-input"
              value={suppForm.paymentNumber}
              onChange={(e) => setSuppForm({ ...suppForm, paymentNumber: e.target.value })}
              placeholder="Auto-generated if blank"
            />
          </div>
          {userRole === 'super_admin' && (
            <div className="field-group">
              <label className="field-label field-label--required">Branch</label>
              <select
                className="field-select"
                value={suppForm.branchId}
                onChange={(e) => setSuppForm({ ...suppForm, branchId: e.target.value })}
              >
                <option value="">Select Branch...</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>{b.branchName}</option>
                ))}
              </select>
              {suppValidationErrors.branchId && <span className="field-error">{suppValidationErrors.branchId}</span>}
            </div>
          )}
        </div>

        <div className="field-group">
          <label className="field-label">Remarks / Notes</label>
          <textarea
            className="field-textarea"
            value={suppForm.remarks}
            onChange={(e) => setSuppForm({ ...suppForm, remarks: e.target.value })}
            placeholder="Add payment notes..."
            rows={3}
          />
        </div>
      </FormDrawer>

      {/* ── CONFIRM DIALOGS ── */}
      <ConfirmDialog
        isOpen={custConfirmDialog.isOpen}
        title="Delete Customer Payment Receipt"
        message="Are you sure you want to delete this payment receipt? This action is permanent and will revert the client outstanding balance calculation."
        onConfirm={async () => {
          try {
            await deleteCustPayment(custConfirmDialog.id).unwrap();
            setCustConfirmDialog({ isOpen: false, id: null });
          } catch (err) {
            alert(err?.data?.message || 'Failed to delete payment.');
          }
        }}
        onCancel={() => setCustConfirmDialog({ isOpen: false, id: null })}
      />

      <ConfirmDialog
        isOpen={suppConfirmDialog.isOpen}
        title="Delete Supplier Payment Record"
        message="Are you sure you want to delete this supplier payment log? This action is permanent and will revert the supplier pending payment calculation."
        onConfirm={async () => {
          try {
            await deleteSuppPayment(suppConfirmDialog.id).unwrap();
            setSuppConfirmDialog({ isOpen: false, id: null });
          } catch (err) {
            alert(err?.data?.message || 'Failed to delete payment.');
          }
        }}
        onCancel={() => setSuppConfirmDialog({ isOpen: false, id: null })}
      />
    </div>
  );
};

export default PaymentsPage;
