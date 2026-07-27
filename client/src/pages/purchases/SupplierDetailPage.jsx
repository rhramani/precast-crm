import { useState, useMemo } from 'react';
import { Edit2, ClipboardList, DollarSign, CheckCircle, AlertTriangle, History, Printer } from 'lucide-react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentRole, selectCurrentBranchId } from '../../store/slices/authSlice';
import {
  useGetSupplierQuery,
  useGetSupplierLedgerQuery,
  useGetSupplierOutstandingQuery,
  useUpdateSupplierMutation,
  useCreateSupplierPaymentMutation,
  useGetPurchaseOrdersQuery,
} from '../../store/api/purchaseApi';
import { useGetBranchesQuery } from '../../store/api/branchApi';
import FormDrawer from '../../components/ui/FormDrawer';
import StatusBadge from '../../components/ui/StatusBadge';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input/max';
import 'react-phone-number-input/style.css';
import './SupplierDetail.css';
import { restrictPhoneNumber } from '../../utils/phoneUtils';

/* ── Avatar helper ───────────────────────────────────────── */
const getInitials = (name = '') =>
  name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

/* ── Info Item ───────────────────────────────────────────── */
const InfoItem = ({ label, value }) => (
  <div className="cd-info-item">
    <div className="cd-info-item__label">{label}</div>
    <div className={`cd-info-item__value ${!value ? 'cd-info-item__value--empty' : ''}`}>
      {value || '—'}
    </div>
  </div>
);

/* ── Main Component ──────────────────────────────────────── */
const SupplierDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [supplierCountry, setSupplierCountry] = useState('IN');

  /* ── Queries ─────────────────────────────────────────── */
  const { data: supplierRes, isLoading: supplierLoading, error: supplierError } = useGetSupplierQuery(id);
  const { data: ledgerRes, isLoading: ledgerLoading } = useGetSupplierLedgerQuery(id);
  const { data: outstandingRes, isLoading: outLoading } = useGetSupplierOutstandingQuery(id);
  const { data: ordersRes } = useGetPurchaseOrdersQuery({ limit: 1000 });
  const { data: branchData } = useGetBranchesQuery({ limit: 100 });

  const supplier = supplierRes?.data?.supplier;
  const ledger = ledgerRes?.data;
  const outstanding = outstandingRes?.data;
  const allOrders = ordersRes?.data?.orders || [];
  const branches = branchData?.data?.branches || [];

  const supplierOrders = allOrders.filter(
    (order) => (order.supplierId?._id || order.supplierId) === id
  );

  /* ── Mutations ───────────────────────────────────────── */
  const [updateSupplier] = useUpdateSupplierMutation();

  /* ── Redux auth state ── */
  const userRole = useSelector(selectCurrentRole);
  const userBranchId = useSelector(selectCurrentBranchId);

  /* ── Log Payment states ── */
  const [createPayment] = useCreateSupplierPaymentMutation();
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentMethod: 'bank_transfer',
    paymentNumber: '',
    paymentDate: '',
    referenceNumber: '',
    remarks: '',
    branchId: '',
  });
  const [paymentValidationErrors, setPaymentValidationErrors] = useState({});

  const handleOpenLogPayment = () => {
    setPaymentForm({
      amount: '',
      paymentMethod: 'bank_transfer',
      paymentNumber: '',
      paymentDate: new Date().toISOString().split('T')[0],
      referenceNumber: '',
      remarks: '',
      branchId: userRole === 'super_admin' ? '' : userBranchId || '',
    });
    setPaymentValidationErrors({});
    setPaymentDrawerOpen(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaymentValidationErrors({});

    const errors = {};
    const amt = Number(paymentForm.amount);
    if (!paymentForm.amount || isNaN(amt) || amt <= 0) {
      errors.amount = 'Amount must be a positive number';
    }
    if (userRole === 'super_admin' && !paymentForm.branchId) {
      errors.branchId = 'Branch assignment is required';
    }

    if (Object.keys(errors).length > 0) {
      setPaymentValidationErrors(errors);
      return;
    }

    try {
      await createPayment({
        supplierId: id,
        ...paymentForm,
      }).unwrap();
      setPaymentDrawerOpen(false);
    } catch (err) {
      setPaymentValidationErrors({ general: err?.data?.message || 'Payment registry failed.' });
    }
  };

  /* ── Edit Drawer ─────────────────────────────────────── */
  const handleOpenEdit = () => {
    setForm({
      supplierName: supplier?.supplierName || '',
      contactPerson: supplier?.contactPerson || '',
      mobileNumber: supplier?.mobileNumber || '',
      email: supplier?.email || '',
      gstNumber: supplier?.gstNumber || '',
      paymentTerms: supplier?.paymentTerms || '',
      address: supplier?.address || '',
    });
    setValidationErrors({});
    setDrawerOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationErrors({});
    const errors = {};
    if (!form.supplierName?.trim()) errors.supplierName = 'Supplier name is required';
    if (!form.mobileNumber || !form.mobileNumber.trim()) {
      errors.mobileNumber = 'Mobile number is required';
    } else if (!isValidPhoneNumber(form.mobileNumber)) {
      errors.mobileNumber = 'Please enter a valid mobile number for the selected country';
    }
    if (form.gstNumber && form.gstNumber.trim().length !== 15) {
      errors.gstNumber = 'GSTIN must be exactly 15 characters';
    }
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      await updateSupplier({ id, ...form }).unwrap();
      setDrawerOpen(false);
    } catch (err) {
      setValidationErrors({ general: err?.data?.message || 'Save failed.' });
    }
  };

  /* ── Loading / Error states ──────────────────────────── */
  if (supplierLoading) {
    return <div className="cd-loading">Loading supplier profile…</div>;
  }
  if (supplierError || !supplier) {
    return (
      <div className="cd-loading" style={{ flexDirection: 'column', gap: 12 }}>
        <span style={{ color: 'var(--color-danger)' }}>⚠️ Supplier not found.</span>
        <button onClick={() => navigate('/purchases/suppliers')} className="btn btn--secondary">← Back to Suppliers</button>
      </div>
    );
  }

  /* ── Outstanding stats ───────────────────────────────── */
  const pendingPaymentAmt = outstanding?.pendingPayment ?? 0;
  const totalPurchased = outstanding?.totalPurchased ?? 0;
  const totalPaid = outstanding?.totalPaid ?? 0;
  const orderCount = outstanding?.orderCount ?? supplierOrders.length;

  return (
    <div className="cd-page">
      {/* ── Back Navigation ── */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button className="cd-header__back" onClick={() => navigate('/purchases/suppliers')}>
          ← Back to Suppliers
        </button>
      </div>

      {/* ── Profile Header Card ── */}
      <div className="cd-header-card">
        <div className="cd-header__identity">
          <div className="cd-avatar-ring">
            <div className="cd-avatar">{getInitials(supplier.supplierName)}</div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 className="cd-header__name">{supplier.supplierName}</h1>
              <StatusBadge status={supplier.status} />
            </div>
            <p className="cd-header__company">
              {supplier.mobileNumber} {supplier.email ? `· ${supplier.email}` : ''}
            </p>
          </div>
        </div>
        <div className="cd-header__actions">
          <button className="btn btn--white" onClick={handleOpenEdit} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Edit2 size={14} />
            Edit Profile
          </button>
          <button className="btn btn--glass" onClick={handleOpenLogPayment} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <DollarSign size={14} />
            Log Payment
          </button>
          <button className="btn btn--glass" onClick={() => window.print()} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.18)', border: '1px solid rgba(255, 255, 255, 0.3)' }}>
            <Printer size={14} />
            Print Ledger
          </button>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="cd-stats">
        <div className="cd-stat-card cd-stat-card--info">
          <span className="cd-stat-card__label">Total Purchased</span>
          <span className="cd-stat-card__value" style={{ color: 'var(--color-info)' }}>
            {`₹${totalPurchased.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>
            From received purchase orders
          </span>
        </div>

        <div className="cd-stat-card cd-stat-card--success">
          <span className="cd-stat-card__label">Total Paid</span>
          <span className="cd-stat-card__value cd-stat-card__value--success">
            {`₹${totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>
            Paid so far
          </span>
        </div>

        <div className={`cd-stat-card ${pendingPaymentAmt > 0 ? 'cd-stat-card--danger' : 'cd-stat-card--success'}`}>
          <span className="cd-stat-card__label">Pending Payment</span>
          <span className={`cd-stat-card__value ${pendingPaymentAmt > 0 ? 'cd-stat-card__value--danger' : 'cd-stat-card__value--success'}`}>
            {`₹${pendingPaymentAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>
            {pendingPaymentAmt === 0 ? 'Settled' : 'Payment due'}
          </span>
        </div>

        <div className="cd-stat-card cd-stat-card--warning">
          <span className="cd-stat-card__label">Purchase Orders</span>
          <span className="cd-stat-card__value" style={{ color: 'var(--color-warning)' }}>
            {orderCount}
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: '500' }}>
            Orders placed
          </span>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="cd-tabs">
        {['overview', 'payments', 'orders'].map((tab) => (
          <button
            key={tab}
            className={`cd-tab ${activeTab === tab ? 'cd-tab--active' : ''}`}
            onClick={() => setActiveTab(tab)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {tab === 'overview' && <><ClipboardList size={15} /> Overview</>}
            {tab === 'payments' && <><History size={15} /> Payments Ledger</>}
            {tab === 'orders' && <><ClipboardList size={15} /> Purchase Orders</>}
          </button>
        ))}
      </div>

      {/* ── Tab: Overview ── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Contact info */}
          <div className="cd-panel">
            <h3 className="cd-panel__title">Contact Information</h3>
            <div className="cd-info-grid">
              <InfoItem label="Contact Person" value={supplier.contactPerson} />
              <InfoItem label="Mobile Number" value={supplier.mobileNumber} />
              <InfoItem label="Email Address" value={supplier.email} />
              <InfoItem label="GSTIN (GST Number)" value={supplier.gstNumber} />
              <InfoItem label="Payment Terms" value={supplier.paymentTerms} />
              <InfoItem label="Member Since" value={new Date(supplier.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} />
            </div>
            <div className="cd-address-container">
              <div className="cd-address-card">
                <div className="cd-address-card__title">Office Address</div>
                <div className={`cd-address-card__content ${!supplier.address ? 'cd-info-item__value--empty' : ''}`}>
                  {supplier.address || '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Payments Ledger ── */}
      {activeTab === 'payments' && (
        <div className="cd-panel">
          <h3 className="cd-panel__title">Payments Ledger</h3>
          {ledgerLoading ? (
            <div className="cd-loading">Loading payments…</div>
          ) : !ledger?.transactions?.length ? (
            <div className="cd-empty">
              <div className="cd-empty__icon" style={{ opacity: 0.5 }}><DollarSign size={40} /></div>
              <div className="cd-empty__text">No payments recorded for this supplier yet.</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="cd-ledger-table">
                <thead>
                  <tr>
                    <th>Voucher #</th>
                    <th>Payment Date</th>
                    <th>Payment Mode</th>
                    <th>Reference No.</th>
                    <th>Remarks</th>
                    <th style={{ textAlign: 'right' }}>Amount Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td style={{ fontWeight: 'var(--font-medium)' }}>{tx.paymentNumber}</td>
                      <td style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)' }}>
                        {tx.date ? new Date(tx.date).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>
                        {tx.paymentMethod?.replace('_', ' ') || '—'}
                      </td>
                      <td style={{ color: 'var(--color-text-secondary)' }}>{tx.referenceNumber || '—'}</td>
                      <td style={{ color: 'var(--color-text-secondary)' }}>{tx.remarks || '—'}</td>
                      <td className="amount" style={{ color: 'var(--color-success)', fontWeight: 'var(--font-semibold)' }}>
                        ₹{(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* Summary row */}
                <tfoot>
                  <tr style={{ background: 'var(--color-bg)' }}>
                    <td colSpan={5} style={{ fontWeight: 'var(--font-semibold)', padding: '10px 12px', borderTop: '2px solid var(--color-border)' }}>
                      Total Paid
                    </td>
                    <td className="amount" style={{ borderTop: '2px solid var(--color-border)', fontWeight: 'var(--font-bold)', color: 'var(--color-success)' }}>
                      ₹{(ledger.summary?.totalPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr style={{ background: 'var(--color-bg)' }}>
                    <td colSpan={5} style={{ fontWeight: 'var(--font-semibold)', padding: '6px 12px 10px', color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)' }}>
                      Pending Balance
                    </td>
                    <td className="amount" style={{ fontWeight: 'var(--font-bold)', color: ledger.summary?.pendingPayment > 0 ? 'var(--color-danger)' : 'var(--color-success)', fontSize: 'var(--text-sm)' }}>
                      ₹{(ledger.summary?.pendingPayment || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Purchase Orders ── */}
      {activeTab === 'orders' && (
        <div className="cd-panel">
          <h3 className="cd-panel__title">Linked Purchase Orders</h3>
          {supplierOrders.length === 0 ? (
            <div className="cd-empty">
              <div className="cd-empty__icon" style={{ opacity: 0.5 }}><ClipboardList size={40} /></div>
              <div className="cd-empty__text">No purchase orders found for this supplier.</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="cd-ledger-table">
                <thead>
                  <tr>
                    <th>PO Number</th>
                    <th>Expected Delivery</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Sub Total</th>
                    <th style={{ textAlign: 'right' }}>Tax (18%)</th>
                    <th style={{ textAlign: 'right' }}>Grand Total</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierOrders.map((order) => (
                    <tr key={order._id}>
                      <td style={{ fontWeight: 'var(--font-medium)' }}>{order.poNumber}</td>
                      <td style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)' }}>
                        {order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="amount" style={{ color: 'var(--color-text-secondary)' }}>
                        ₹{(order.subTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="amount" style={{ color: 'var(--color-text-secondary)' }}>
                        ₹{(order.taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="amount" style={{ fontWeight: 'var(--font-semibold)' }}>
                        ₹{(order.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <Link to={`/purchases/orders/${order._id}`} className="btn btn--secondary btn--sm" style={{ padding: '4px 10px', fontSize: '11px' }}>
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Log Payment Drawer ── */}
      <FormDrawer
        open={paymentDrawerOpen}
        onClose={() => setPaymentDrawerOpen(false)}
        title={`Log Supplier Payment - ${supplier.supplierName}`}
        footer={
          <>
            <button onClick={() => setPaymentDrawerOpen(false)} className="btn btn--secondary">Cancel</button>
            <button onClick={handlePaymentSubmit} className="btn btn--primary">Save</button>
          </>
        }
      >
        {paymentValidationErrors.general && (
          <div className="field-error" style={{ display: 'block', marginBottom: 12 }}>{paymentValidationErrors.general}</div>
        )}

        <div
          style={{
            borderRadius: 'var(--radius-sm)',
            marginBottom: '16px',
            overflow: 'hidden',
            border: '1px solid var(--color-border)',
          }}
        >
          {/* Header */}
          <div style={{
            background: 'var(--color-primary)',
            color: '#fff',
            padding: '8px 14px',
            fontSize: 'var(--text-xs)',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}>
            {supplier.supplierName} — Payment Summary
          </div>
          {/* Stats grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1px',
            background: 'var(--color-border)',
          }}>
            <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Total Purchased</div>
              <div style={{ fontWeight: '600', fontSize: 'var(--text-sm)' }}>
                ₹{totalPurchased.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Already Paid</div>
              <div style={{ fontWeight: '600', fontSize: 'var(--text-sm)', color: 'var(--color-success)' }}>
                ₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div style={{ background: 'var(--color-surface)', padding: '10px 12px' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginBottom: '3px' }}>Pending Balance</div>
              <div style={{ fontWeight: '700', fontSize: 'var(--text-sm)', color: pendingPaymentAmt > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                ₹{pendingPaymentAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label field-label--required">Payment Amount (₹)</label>
            <input
              type="number"
              className="field-input"
              value={paymentForm.amount}
              onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              placeholder="e.g. 50000"
            />
            {paymentValidationErrors.amount && <span className="field-error">{paymentValidationErrors.amount}</span>}
          </div>

          <div className="field-group">
            <label className="field-label">Payment Date</label>
            <input
              type="date"
              className="field-input"
              value={paymentForm.paymentDate}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Payment Mode</label>
            <select
              className="field-select"
              value={paymentForm.paymentMethod}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
            >
              <option value="bank_transfer">Bank Transfer (NEFT/RTGS/UPI)</option>
              <option value="cheque">Cheque</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Voucher Number (Optional)</label>
            <input
              type="text"
              className="field-input"
              value={paymentForm.paymentNumber}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentNumber: e.target.value })}
              placeholder="Auto-generated if empty"
            />
          </div>
        </div>

        <div className="form-row">
          {userRole === 'super_admin' && (
            <div className="field-group">
              <label className="field-label field-label--required">Branch Assignment</label>
              <select
                className="field-select"
                value={paymentForm.branchId}
                onChange={(e) => setPaymentForm({ ...paymentForm, branchId: e.target.value })}
              >
                <option value="">-- Select Branch --</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>{b.branchName}</option>
                ))}
              </select>
              {paymentValidationErrors.branchId && <span className="field-error">{paymentValidationErrors.branchId}</span>}
            </div>
          )}

          <div className="field-group">
            <label className="field-label">Reference Number (Optional)</label>
            <input
              type="text"
              className="field-input"
              value={paymentForm.referenceNumber}
              onChange={(e) => setPaymentForm({ ...paymentForm, referenceNumber: e.target.value })}
              placeholder="e.g. UTR / Tx ID / Cheque #"
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Remarks</label>
          <textarea
            className="field-textarea"
            value={paymentForm.remarks}
            onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
            placeholder="e.g. Part payment for concrete supply"
            rows={3}
          />
        </div>
      </FormDrawer>

      {/* ── Edit Supplier Profile Drawer ── */}
      <FormDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Edit Supplier"
        footer={
          <>
            <button onClick={() => setDrawerOpen(false)} className="btn btn--secondary">Cancel</button>
            <button onClick={handleSubmit} className="btn btn--primary">Save</button>
          </>
        }
      >
        {validationErrors.general && <div className="field-error">{validationErrors.general}</div>}

        {form && (
          <>
            <div className="field-group">
              <label className="field-label field-label--required">Supplier Name</label>
              <input
                type="text"
                className="field-input"
                value={form.supplierName}
                onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
              />
              {validationErrors.supplierName && <span className="field-error">{validationErrors.supplierName}</span>}
            </div>

            <div className="form-row">
              <div className="field-group">
                <label className="field-label">Contact Person</label>
                <input
                  type="text"
                  className="field-input"
                  value={form.contactPerson}
                  onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label field-label--required">Mobile Number</label>
                <PhoneInput
                  value={form.mobileNumber}
                  onChange={(val) => setForm({ ...form, mobileNumber: restrictPhoneNumber(val || '', supplierCountry) })}
                  onCountryChange={setSupplierCountry}
                  defaultCountry="IN"
                  international
                  limitMaxLength
                />
                {validationErrors.mobileNumber && <span className="field-error">{validationErrors.mobileNumber}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="field-group">
                <label className="field-label">Email Address</label>
                <input
                  type="email"
                  className="field-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">GSTIN (GST Number)</label>
                <input
                  type="text"
                  className="field-input"
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase().replace(/\s/g, '') })}
                  maxLength={15}
                />
                {validationErrors.gstNumber && <span className="field-error">{validationErrors.gstNumber}</span>}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Payment Terms</label>
              <input
                type="text"
                className="field-input"
                value={form.paymentTerms}
                onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label className="field-label">Office Address</label>
              <textarea
                className="field-textarea"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                rows={3}
              />
            </div>
          </>
        )}
      </FormDrawer>
    </div>
  );
};

export default SupplierDetailPage;
