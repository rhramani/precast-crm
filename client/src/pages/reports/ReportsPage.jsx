import { useState } from 'react';
import {
  useGetProductionReportQuery,
  useGetInventoryReportQuery,
  useGetCustomerReportQuery,
  useGetProjectReportQuery,
  useGetFinancialReportQuery,
} from '../../store/api/reportApi';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import DateFilterBar from '../../components/ui/DateFilterBar';
import { DollarSign, Factory, Package2, Users, Folder, Download } from 'lucide-react';
import './ReportsPage.css';

// ── XLSX export helper ──────────────────────────────────────────────────
const exportReportToXLSX = async (sheetName, headers, rows, filterPeriod = 'all') => {
  const XLSX = await import('xlsx');
  const wsData = [
    [`Report: ${sheetName}`, `Period: ${filterPeriod.toUpperCase()}`, `Exported: ${new Date().toLocaleString()}`],
    [],
    headers,
    ...rows,
  ];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `${sheetName.toLowerCase().replace(/\s+/g, '_')}_${filterPeriod}_${dateStr}.xlsx`;
  XLSX.writeFile(wb, filename);
};

const TABS = [
  {
    key: 'financial',
    label: 'Financial Report',
    icon: <DollarSign size={16} className="rpt-tab__icon" />,
  },
  {
    key: 'production',
    label: 'Production Report',
    icon: <Factory size={16} className="rpt-tab__icon" />,
  },
  {
    key: 'inventory',
    label: 'Inventory Report',
    icon: <Package2 size={16} className="rpt-tab__icon" />,
  },
  {
    key: 'customer',
    label: 'Customer Outstanding',
    icon: <Users size={16} className="rpt-tab__icon" />,
  },
  {
    key: 'projects',
    label: 'Project Analytics',
    icon: <Folder size={16} className="rpt-tab__icon" />,
  },
];

// ── Shared Export Button ────────────────────────────────────────────────
const ExportBtn = ({ onClick, disabled }) => (
  <button
    className="rpt-export-btn"
    onClick={onClick}
    disabled={disabled}
    title="Export to Excel (.xlsx)"
  >
    <Download size={16} className="rpt-export-btn__icon" />
    Export XLSX
  </button>
);

// ── KPI Card helper ─────────────────────────────────────────────────────
const KpiCard = ({ label, value, sub, color = '' }) => (
  <div className={`rpt-kpi-card ${color ? `rpt-kpi-card--${color}` : ''}`}>
    <div className="rpt-kpi-label">{label}</div>
    <div className="rpt-kpi-value">{value}</div>
    {sub && <div className="rpt-kpi-sub">{sub}</div>}
  </div>
);

// ═══════════════════════════════════════════════════════════════════════
// TAB 1: FINANCIAL REPORT
// ═══════════════════════════════════════════════════════════════════════
const FinancialTab = ({ queryParams }) => {
  const { data: finRes, isLoading } = useGetFinancialReportQuery(queryParams);

  const handleExport = () => {
    const d = finRes?.data;
    exportReportToXLSX(
      'Financial Report',
      ['Metric Name', 'Category', 'Amount (₹)', 'Details'],
      [
        ['Total Revenue (Payments Received)', 'Revenue', d?.revenue?.totalInvoiced ?? 0, `${d?.revenue?.paymentsCount || 0} customer payment receipt(s)`],
        ['Total Cash Received', 'Revenue', d?.revenue?.totalReceivedCash ?? 0, 'Net cash in hand / bank'],
        ['Materials Purchase Cost', 'Expenses', d?.expenses?.materialsPurchasesCost ?? 0, `${d?.expenses?.poCount || 0} received purchase order(s)`],
        ['Labour / Wages', 'Expenses', d?.expenses?.labourCost ?? 0, `${d?.expenses?.installationsCount || 0} site installation run(s)`],
        ['Direct Site Expenses', 'Expenses', d?.expenses?.directExpenses ?? 0, `${d?.expenses?.expenseCount || 0} logged site expense voucher(s)`],
        ['Total Operating Costs', 'Summary', d?.expenses?.totalOperatingCosts ?? 0, 'Materials + Labour + Direct Expenses'],
        ['Net Operating Earnings', 'Summary', d?.profitability?.netEarnings ?? 0, 'Total Revenue - Total Operating Costs'],
        ['Operating Margin (%)', 'Summary', `${d?.profitability?.marginPercent?.toFixed(2) || 0}%`, 'Earnings as % of Total Revenue'],
      ],
      queryParams.dateFilter || 'all'
    );
  };

  const d = finRes?.data;
  const isPositive = (d?.profitability?.netEarnings ?? 0) >= 0;

  const tableData = d
    ? [
        { metric: 'Total Revenue (Payments Received)', category: 'Revenue', amount: d.revenue?.totalInvoiced, details: `${d.revenue?.paymentsCount || 0} payment receipts` },
        { metric: 'Total Cash Received', category: 'Revenue', amount: d.revenue?.totalReceivedCash, details: 'Verified cash & bank credits' },
        { metric: 'Materials Purchase Cost (POs received)', category: 'Expenses', amount: d.expenses?.materialsPurchasesCost, details: `${d.expenses?.poCount || 0} PO receipts` },
        { metric: 'Labour / Wages (Installation crew)', category: 'Expenses', amount: d.expenses?.labourCost, details: `${d.expenses?.installationsCount || 0} installation site runs` },
        { metric: 'Direct Site Expenses', category: 'Expenses', amount: d.expenses?.directExpenses, details: `${d.expenses?.expenseCount || 0} expense vouchers` },
        { metric: 'Total Operating Costs', category: 'Summary', amount: d.expenses?.totalOperatingCosts, details: 'Sum of all operating expenses' },
        { metric: 'Net Operating Earnings', category: 'Summary', amount: d.profitability?.netEarnings, details: 'Revenue minus operating costs' },
        { metric: 'Operating Margin', category: 'Summary', amount: `${d.profitability?.marginPercent?.toFixed(2)}%`, details: 'Net profit percentage' },
      ]
    : [];

  const columns = [
    {
      key: 'metric',
      label: 'Metric Name',
      render: (val, row) => (
        <span style={{ fontWeight: row.category === 'Summary' ? 700 : 500 }}>{val}</span>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (val) => {
        const colors = { Revenue: 'var(--color-success)', Expenses: 'var(--color-danger)', Summary: 'var(--color-primary)' };
        return (
          <code style={{ fontSize: '12px', background: 'var(--color-primary-light)', padding: '2px 8px', borderRadius: '4px', color: colors[val] || 'inherit' }}>
            {val}
          </code>
        );
      },
    },
    {
      key: 'amount',
      label: 'Amount (₹)',
      render: (val, row) => (
        <strong style={{ color: row.category === 'Revenue' ? 'var(--color-success)' : row.category === 'Expenses' ? 'var(--color-danger)' : 'var(--color-text-primary)' }}>
          {typeof val === 'number' ? `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : val}
        </strong>
      ),
    },
    {
      key: 'details',
      label: 'Details / References',
      render: (val) => <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{val}</span>,
    },
  ];

  return (
    <div className="rpt-tab-content animate-fade-in">
      {/* Hero Card */}
      <div className="rpt-hero-card" style={{ borderLeftColor: isPositive ? 'var(--color-success)' : 'var(--color-danger)' }}>
        <div>
          <div className="rpt-hero-card__label">Net Operating Earnings</div>
          <div className={`rpt-hero-card__value ${isPositive ? 'rpt-hero-card__value--positive' : 'rpt-hero-card__value--negative'}`}>
            ₹{d?.profitability?.netEarnings?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) ?? '—'}
          </div>
          <div className="rpt-hero-card__margin">
            Operating Margin: <strong>{d?.profitability?.marginPercent?.toFixed(2) ?? '—'}%</strong>
          </div>
        </div>
        <div className="rpt-hero-divider" />
        <div className="rpt-hero-stat">
          <span className="rpt-hero-stat__label">Total Revenue (₹)</span>
          <span className="rpt-hero-stat__value">₹{d?.revenue?.totalInvoiced?.toLocaleString('en-IN') ?? '—'}</span>
        </div>
        <div className="rpt-hero-divider" />
        <div className="rpt-hero-stat">
          <span className="rpt-hero-stat__label">Cash Received (₹)</span>
          <span className="rpt-hero-stat__value">₹{d?.revenue?.totalReceivedCash?.toLocaleString('en-IN') ?? '—'}</span>
        </div>
        <div className="rpt-hero-divider" />
        <div className="rpt-hero-stat">
          <span className="rpt-hero-stat__label">Total Costs (₹)</span>
          <span className="rpt-hero-stat__value" style={{ color: 'var(--color-danger)' }}>₹{d?.expenses?.totalOperatingCosts?.toLocaleString('en-IN') ?? '—'}</span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="rpt-kpi-row">
        <KpiCard label="Materials Procurement (₹)" value={`₹${(d?.expenses?.materialsPurchasesCost ?? 0).toLocaleString('en-IN')}`} color="orange" sub={`${d?.expenses?.poCount || 0} received POs`} />
        <KpiCard label="Labour / Wages (₹)" value={`₹${(d?.expenses?.labourCost ?? 0).toLocaleString('en-IN')}`} color="purple" sub={`${d?.expenses?.installationsCount || 0} site installations`} />
        <KpiCard label="Direct Site Expenses (₹)" value={`₹${(d?.expenses?.directExpenses ?? 0).toLocaleString('en-IN')}`} color="red" sub={`${d?.expenses?.expenseCount || 0} site expense vouchers`} />
      </div>

      {/* Section header with export */}
      <div className="rpt-section-header">
        <h3 className="rpt-section-title">Financial Audit Breakdown</h3>
        <ExportBtn onClick={handleExport} disabled={isLoading || !finRes} />
      </div>

      <DataTable
        columns={columns}
        data={tableData}
        isLoading={isLoading}
        limit={20}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={tableData.length}
        emptyMessage="No financial data available for selected period."
      />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// TAB 2: PRODUCTION REPORT
// ═══════════════════════════════════════════════════════════════════════
const ProductionTab = ({ queryParams }) => {
  const { data: prodRes, isLoading } = useGetProductionReportQuery(queryParams);

  const handleExport = () => {
    const orders = prodRes?.data?.orders || [];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.productCode,
      o.productName,
      o.plannedQuantity,
      o.producedQuantity,
      o.damagedQuantity,
      o.status,
      o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '',
    ]);
    exportReportToXLSX(
      'Production Report',
      ['Order #', 'Product Code', 'Product Name', 'Planned Qty (pcs)', 'Produced Qty (pcs)', 'Damaged Qty (pcs)', 'Status', 'Order Date'],
      rows,
      queryParams.dateFilter || 'all'
    );
  };

  const s = prodRes?.data?.summary;
  const orders = prodRes?.data?.orders || [];

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order #',
      render: (val) => <strong>{val}</strong>,
    },
    {
      key: 'productCode',
      label: 'Code',
      render: (val) => (
        <code style={{ fontSize: '12px', background: 'var(--color-primary-light)', padding: '2px 6px', borderRadius: '4px' }}>
          {val}
        </code>
      ),
    },
    { key: 'productName', label: 'Product Name' },
    {
      key: 'plannedQuantity',
      label: 'Planned Qty',
      render: (val) => `${val?.toLocaleString()} pcs`,
    },
    {
      key: 'producedQuantity',
      label: 'Produced Qty',
      render: (val) => <strong style={{ color: 'var(--color-success)' }}>{val?.toLocaleString()} pcs</strong>,
    },
    {
      key: 'damagedQuantity',
      label: 'Damaged Qty',
      render: (val) => <span style={{ color: val > 0 ? 'var(--color-danger)' : 'inherit' }}>{val?.toLocaleString()} pcs</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
  ];

  return (
    <div className="rpt-tab-content animate-fade-in">
      <div className="rpt-kpi-row">
        <KpiCard label="Total Casting Batches" value={s?.totalOrders ?? '—'} color="blue" sub="Production orders logged" />
        <KpiCard label="Planned Volume (Pcs)" value={`${(s?.totalPlanned ?? 0).toLocaleString()} pcs`} color="orange" sub="Targeted output" />
        <KpiCard label="Actual Produced (Pcs)" value={`${(s?.totalProduced ?? 0).toLocaleString()} pcs`} color="green" sub="Real produced output" />
        <KpiCard label="Damaged Volume (Pcs)" value={`${(s?.totalDamaged ?? 0).toLocaleString()} pcs`} color={s?.totalDamaged > 0 ? 'red' : 'green'} sub="Rejections / damage" />
        <KpiCard label="Casting Efficiency" value={`${(s?.efficiencyPercent ?? 0).toFixed(1)}%`} color={parseFloat(s?.efficiencyPercent ?? 0) >= 90 ? 'green' : 'orange'} sub="Produced vs planned" />
      </div>

      <div className="rpt-section-header">
        <h3 className="rpt-section-title">Production Orders List</h3>
        <ExportBtn onClick={handleExport} disabled={isLoading || !prodRes} />
      </div>

      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        limit={50}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={orders.length}
        emptyMessage="No production orders found for selected period."
      />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// TAB 3: INVENTORY REPORT
// ═══════════════════════════════════════════════════════════════════════
const InventoryTab = ({ queryParams }) => {
  const { data: invRes, isLoading } = useGetInventoryReportQuery(queryParams);

  const handleExport = () => {
    const rm = invRes?.data?.rawMaterials;
    const fg = invRes?.data?.finishedGoods;
    const summaryRows = [
      ['Raw Material — Unique Items', rm?.totalItems ?? ''],
      ['Raw Material — Valuation (₹)', rm?.valuation ?? ''],
      ['Raw Material — Low Stock Alerts', rm?.lowStockAlerts ?? ''],
      ['Finished Goods — Unique Designs', fg?.totalItems ?? ''],
      ['Finished Goods — Valuation (₹)', fg?.valuation ?? ''],
    ];
    const fgRows = (fg?.items || []).map((it) => [
      'Finished Product',
      it.productCode,
      it.productName,
      it.available,
      it.dispatchReady,
      it.reserved,
      it.unitCost,
      it.totalValuation,
    ]);
    const rmRows = (rm?.items || []).map((it) => [
      'Raw Material',
      it.category,
      it.materialName,
      `${it.currentQuantity} ${it.unit}`,
      '—',
      '—',
      it.purchaseRate,
      it.valuation,
    ]);

    const allRows = [
      ...summaryRows,
      [],
      ['Type', 'Code / Category', 'Item Name', 'Available / Qty', 'Dispatch Ready', 'Reserved', 'Rate / Cost (₹)', 'Total Valuation (₹)'],
      ...fgRows,
      ...rmRows,
    ];
    exportReportToXLSX('Inventory Report', ['Metric / Field', 'Value / Detail'], allRows, queryParams.dateFilter || 'all');
  };

  const rm = invRes?.data?.rawMaterials;
  const fg = invRes?.data?.finishedGoods;
  const fgItems = fg?.items || [];
  const rmItems = rm?.items || [];

  const fgColumns = [
    {
      key: 'productCode',
      label: 'Code',
      render: (val) => (
        <code style={{ fontSize: '12px', background: 'var(--color-success-bg)', padding: '2px 6px', borderRadius: '4px', color: 'var(--color-success)' }}>
          {val}
        </code>
      ),
    },
    { key: 'productName', label: 'Product Name' },
    {
      key: 'available',
      label: 'Available Stock',
      render: (val) => <strong style={{ color: 'var(--color-success)' }}>{val} pcs</strong>,
    },
    {
      key: 'dispatchReady',
      label: 'Ready for Dispatch',
      render: (val) => <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{val} pcs</span>,
    },
    {
      key: 'reserved',
      label: 'Reserved Stock',
      render: (val) => `${val} pcs`,
    },
    {
      key: 'unitCost',
      label: 'Unit Cost (BOM)',
      render: (val) => `₹${val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
    },
    {
      key: 'totalValuation',
      label: 'Stock Valuation (₹)',
      render: (val) => <strong>₹{val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>,
    },
  ];

  const rmColumns = [
    { key: 'materialName', label: 'Material Name' },
    {
      key: 'category',
      label: 'Category',
      render: (val) => (
        <code style={{ fontSize: '12px', background: 'var(--color-primary-light)', padding: '2px 6px', borderRadius: '4px' }}>
          {val}
        </code>
      ),
    },
    {
      key: 'currentQuantity',
      label: 'Current Stock',
      render: (val, row) => <strong>{val} {row.unit}</strong>,
    },
    {
      key: 'minQuantity',
      label: 'Min Level',
      render: (val, row) => `${val} ${row.unit}`,
    },
    {
      key: 'purchaseRate',
      label: 'Purchase Rate',
      render: (val) => `₹${val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
    },
    {
      key: 'valuation',
      label: 'Total Valuation',
      render: (val) => <strong style={{ color: 'var(--color-success)' }}>₹{val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>,
    },
    {
      key: 'isLowStock',
      label: 'Status',
      render: (val) => (val ? <StatusBadge status="out_of_stock" /> : <StatusBadge status="in_stock" />),
    },
  ];

  return (
    <div className="rpt-tab-content animate-fade-in">
      <div className="rpt-kpi-row">
        <KpiCard label="Raw Material Items" value={rm?.totalItems ?? '—'} color="blue" sub="Unique materials tracked" />
        <KpiCard label="Raw Stock Valuation (₹)" value={`₹${(rm?.valuation ?? 0).toLocaleString('en-IN')}`} color="green" sub="Current market value" />
        <KpiCard
          label="Low Stock Alerts"
          value={rm?.lowStockAlerts ?? '—'}
          color={rm?.lowStockAlerts > 0 ? 'red' : 'green'}
          sub="Materials below minimum"
        />
        <KpiCard label="Finished Goods Designs" value={fg?.totalItems ?? '—'} color="purple" sub="Unique cast designs" />
        <KpiCard label="Finished Goods Valuation (₹)" value={`₹${(fg?.valuation ?? 0).toLocaleString('en-IN')}`} color="orange" sub="BOM-based stock value" />
      </div>

      <div className="rpt-section-header">
        <h3 className="rpt-section-title">Finished Products Stock List</h3>
        <ExportBtn onClick={handleExport} disabled={isLoading || !invRes} />
      </div>

      <DataTable
        columns={fgColumns}
        data={fgItems}
        isLoading={isLoading}
        limit={50}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={fgItems.length}
        emptyMessage="No finished goods records found."
      />

      <div className="rpt-section-header" style={{ marginTop: '32px' }}>
        <h3 className="rpt-section-title">Raw Materials Stock Ledger</h3>
      </div>

      <DataTable
        columns={rmColumns}
        data={rmItems}
        isLoading={isLoading}
        limit={50}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={rmItems.length}
        emptyMessage="No raw material items recorded."
      />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// TAB 4: CUSTOMER OUTSTANDING
// ═══════════════════════════════════════════════════════════════════════
const CustomerTab = ({ queryParams }) => {
  const { data: custRes, isLoading } = useGetCustomerReportQuery(queryParams);

  const handleExport = () => {
    const rows = (custRes?.data?.customers || []).map((c) => [
      c.customerName,
      c.companyName || '',
      c.mobile || '',
      c.email || '',
      c.gstNumber || '',
      c.totalInvoiced ?? 0,
      c.totalPaid ?? 0,
      c.outstanding ?? 0,
      c.status || 'active',
    ]);
    exportReportToXLSX(
      'Customer Outstanding',
      ['Customer Name', 'Company', 'Mobile', 'Email', 'GST Number', 'Contract Value (₹)', 'Total Paid (₹)', 'Outstanding Balance (₹)', 'Account Status'],
      rows,
      queryParams.dateFilter || 'all'
    );
  };

  const customers = custRes?.data?.customers || [];
  const totalOutstanding = customers.reduce((sum, c) => sum + (c.outstanding || 0), 0);
  const totalInvoiced = customers.reduce((sum, c) => sum + (c.totalInvoiced || 0), 0);
  const totalPaid = customers.reduce((sum, c) => sum + (c.totalPaid || 0), 0);
  const overdueCount = customers.filter((c) => c.outstanding > 0).length;

  const columns = [
    { key: 'customerName', label: 'Customer Name', render: (val) => <strong>{val}</strong> },
    {
      key: 'companyName',
      label: 'Company',
      render: (val) => val || <span style={{ color: 'var(--color-text-secondary)' }}>—</span>,
    },
    { key: 'mobile', label: 'Mobile / Contact' },
    {
      key: 'gstNumber',
      label: 'GST #',
      render: (val) => val ? (
        <code style={{ fontSize: '11px', background: 'var(--color-bg-subtle)', padding: '2px 6px', borderRadius: '4px' }}>
          {val}
        </code>
      ) : <span style={{ color: 'var(--color-text-secondary)' }}>—</span>,
    },
    {
      key: 'totalInvoiced',
      label: 'Contract Value (₹)',
      render: (val) => <strong>₹{val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>,
    },
    {
      key: 'totalPaid',
      label: 'Total Paid (₹)',
      render: (val) => <span style={{ color: 'var(--color-success)' }}>₹{val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>,
    },
    {
      key: 'outstanding',
      label: 'Outstanding Balance (₹)',
      render: (val) => (
        <strong style={{ color: val > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
          ₹{val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </strong>
      ),
    },
  ];

  return (
    <div className="rpt-tab-content animate-fade-in">
      <div className="rpt-kpi-row">
        <KpiCard label="Total Contract Value (₹)" value={`₹${totalInvoiced.toLocaleString('en-IN')}`} color="blue" sub="From accepted quotations" />
        <KpiCard label="Total Collected (₹)" value={`₹${totalPaid.toLocaleString('en-IN')}`} color="green" sub="Payments received" />
        <KpiCard label="Total Outstanding (₹)" value={`₹${totalOutstanding.toLocaleString('en-IN')}`} color={totalOutstanding > 0 ? 'red' : 'green'} sub="Accounts receivable balance" />
        <KpiCard label="Overdue Customers" value={overdueCount} color={overdueCount > 0 ? 'orange' : 'green'} sub="With pending balance" />
      </div>

      <div className="rpt-section-header">
        <h3 className="rpt-section-title">Customer Outstanding Statement</h3>
        <ExportBtn onClick={handleExport} disabled={isLoading || !custRes} />
      </div>

      <DataTable
        columns={columns}
        data={customers}
        isLoading={isLoading}
        limit={100}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={customers.length}
        emptyMessage="No sales history recorded for selected period."
      />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// TAB 5: PROJECT ANALYTICS
// ═══════════════════════════════════════════════════════════════════════
const ProjectsTab = ({ queryParams }) => {
  const { data: projRes, isLoading } = useGetProjectReportQuery(queryParams);

  const handleExport = () => {
    const rows = (projRes?.data?.projects || []).map((p) => [
      p.projectName,
      p.customerName,
      p.status || 'planned',
      p.sitesCount,
      p.valuation ?? 0,
      `Planned: ${p.sitesBreakdown?.planned || 0} | In Progress: ${p.sitesBreakdown?.in_progress || 0} | Completed: ${p.sitesBreakdown?.completed || 0}`,
    ]);
    exportReportToXLSX(
      'Project Analytics',
      ['Project Name', 'Client', 'Project Status', 'Sites Count', 'Valuation (₹)', 'Sites Breakdown'],
      rows,
      queryParams.dateFilter || 'all'
    );
  };

  const projects = projRes?.data?.projects || [];
  const sitesBreakdown = projRes?.data?.overallSitesBreakdown || {};
  const totalValuation = projects.reduce((sum, p) => sum + (p.valuation || 0), 0);
  const totalSites = projects.reduce((sum, p) => sum + (p.sitesCount || 0), 0);

  const columns = [
    { key: 'projectName', label: 'Project Name', render: (val) => <strong>{val}</strong> },
    {
      key: 'customerName',
      label: 'Client',
      render: (val) => val || <span style={{ color: 'var(--color-text-secondary)' }}>—</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'sitesCount',
      label: 'Sites',
      render: (val) => (
        <code style={{ fontSize: '12px', background: 'var(--color-primary-light)', padding: '2px 8px', borderRadius: '4px' }}>
          {val} {val === 1 ? 'site' : 'sites'}
        </code>
      ),
    },
    {
      key: 'valuation',
      label: 'Project Valuation (₹)',
      render: (val) =>
        val ? (
          <strong>₹{val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
        ) : (
          <span style={{ color: 'var(--color-text-secondary)', fontSize: '12px' }}>No accepted quote</span>
        ),
    },
    {
      key: 'sitesBreakdown',
      label: 'Sites Progress Breakdown',
      render: (val) => (
        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
          P: {val?.planned || 0} &nbsp;|&nbsp; IP: {val?.in_progress || 0} &nbsp;|&nbsp; C: {val?.completed || 0}
        </span>
      ),
    },
  ];

  return (
    <div className="rpt-tab-content animate-fade-in">
      <div className="rpt-kpi-row">
        <KpiCard label="Total Projects" value={projects.length} color="blue" sub="In portfolio" />
        <KpiCard label="Total Sites" value={totalSites} color="orange" sub="Across all projects" />
        <KpiCard label="Portfolio Valuation (₹)" value={`₹${totalValuation.toLocaleString('en-IN')}`} color="green" sub="From accepted quotations" />
      </div>

      {/* Sites breakdown chips */}
      {Object.keys(sitesBreakdown).length > 0 && (
        <div className="rpt-sites-row">
          {Object.entries(sitesBreakdown).map(([status, count]) => (
            <div key={status} className="rpt-site-chip">
              <div className="rpt-site-chip__label">{status.replace('_', ' ')}</div>
              <div className="rpt-site-chip__value">{count} <span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--color-text-secondary)' }}>sites</span></div>
            </div>
          ))}
        </div>
      )}

      <div className="rpt-section-header">
        <h3 className="rpt-section-title">Projects Portfolio List</h3>
        <ExportBtn onClick={handleExport} disabled={isLoading || !projRes} />
      </div>

      <DataTable
        columns={columns}
        data={projects}
        isLoading={isLoading}
        limit={100}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={projects.length}
        emptyMessage="No active projects found for selected period."
      />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// MAIN REPORTS PAGE
// ═══════════════════════════════════════════════════════════════════════
const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState('financial');
  const [dateFilter, setDateFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const queryParams = {
    dateFilter,
    ...(dateFilter === 'custom' && startDate && endDate ? { startDate, endDate } : {}),
  };

  return (
    <div className="reports-page">
      {/* Header */}
      <div className="rpt-header">
        <div>
          <h1 className="rpt-title">Multi-Branch Analytics &amp; Reports</h1>
          <p className="rpt-subtitle">Real-time aggregates across operations, materials, accounts receivable, and cash margins</p>
        </div>
      </div>

      {/* Date Range Filter Bar */}
      <DateFilterBar
        dateFilter={dateFilter}
        startDate={startDate}
        endDate={endDate}
        onFilterChange={setDateFilter}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      {/* Tab Bar */}
      <div className="rpt-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`rpt-tab ${activeTab === tab.key ? 'rpt-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.icon}
            <span className="rpt-tab__label">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="rpt-content">
        {activeTab === 'financial'  && <FinancialTab queryParams={queryParams} />}
        {activeTab === 'production' && <ProductionTab queryParams={queryParams} />}
        {activeTab === 'inventory'  && <InventoryTab queryParams={queryParams} />}
        {activeTab === 'customer'   && <CustomerTab queryParams={queryParams} />}
        {activeTab === 'projects'   && <ProjectsTab queryParams={queryParams} />}
      </div>
    </div>
  );
};

export default ReportsPage;
