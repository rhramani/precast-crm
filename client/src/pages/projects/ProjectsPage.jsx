import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useGetProjectsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
} from '../../store/api/projectApi';
import { useGetCustomersQuery } from '../../store/api/customerApi';
import DataTable from '../../components/ui/DataTable';
import FormDrawer from '../../components/ui/FormDrawer';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ActionsDropdown from '../../components/ui/ActionsDropdown';

const ProjectsPage = () => {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Queries
  const { data, isLoading } = useGetProjectsQuery({
    page,
    limit,
    search,
    status: statusFilter,
    sortBy,
    sortOrder,
  });

  const { data: customersRes } = useGetCustomersQuery({ limit: 100 });
  const customers = customersRes?.data?.customers || [];

  // Mutations
  const [createProject] = useCreateProjectMutation();
  const [updateProject] = useUpdateProjectMutation();
  const [deleteProject] = useDeleteProjectMutation();
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, id: null });

  // Drawer States
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [form, setForm] = useState({
    customerId: '',
    projectName: '',
    description: '',
    status: 'planned',
    runningFoot: 0,
    height: 0,
    projectArea: 0,
    perSqftPrice: 0,
    withGst: true,
    gstRate: 18,
  });

  const [validationErrors, setValidationErrors] = useState({});

  const handleDimensionChange = (field, val) => {
    const num = val === '' ? '' : Number(val);
    const updated = { ...form, [field]: num };
    const rf = field === 'runningFoot' ? Number(num || 0) : Number(form.runningFoot || 0);
    const ht = field === 'height' ? Number(num || 0) : Number(form.height || 0);
    if (rf > 0 && ht > 0) {
      updated.projectArea = Math.round(rf * ht * 100) / 100;
    }
    setForm(updated);
  };

  const handleSearch = (val) => {
    setSearch(val);
    setPage(1);
  };

  const handleSort = ({ sortBy: field, sortOrder: order }) => {
    setSortBy(field);
    setSortOrder(order);
  };

  const handleOpenAdd = () => {
    setSelectedProject(null);
    setForm({
      customerId: '',
      projectName: '',
      description: '',
      status: 'planned',
      runningFoot: 0,
      height: 0,
      projectArea: 0,
      perSqftPrice: 0,
      withGst: true,
      gstRate: 18,
    });
    setValidationErrors({});
    setDrawerOpen(true);
  };

  const handleOpenEdit = (project) => {
    setSelectedProject(project);
    setForm({
      customerId: project.customerId?._id || project.customerId || '',
      projectName: project.projectName || '',
      description: project.description || '',
      status: project.status || 'planned',
      runningFoot: project.runningFoot || 0,
      height: project.height || 0,
      projectArea: project.projectArea || 0,
      perSqftPrice: project.perSqftPrice || 0,
      withGst: project.withGst !== undefined ? project.withGst : true,
      gstRate: project.gstRate || 18,
    });
    setValidationErrors({});
    setDrawerOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationErrors({});

    const errors = {};
    if (!form.customerId)   errors.customerId = 'Customer mapping is required';
    if (!form.projectName.trim()) errors.projectName = 'Project name is required';

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      const payload = {
        ...form,
        runningFoot: Number(form.runningFoot || 0),
        height: Number(form.height || 0),
        projectArea: Number(form.projectArea || 0),
        perSqftPrice: Number(form.perSqftPrice || 0),
        withGst: Boolean(form.withGst),
        gstRate: Number(form.gstRate || 18),
      };

      if (selectedProject) {
        const { customerId, ...updateData } = payload;
        await updateProject({ id: selectedProject._id, ...updateData }).unwrap();
      } else {
        await createProject(payload).unwrap();
      }
      setDrawerOpen(false);
    } catch (err) {
      setValidationErrors({ general: err?.data?.message || 'Save operation failed.' });
    }
  };

  const handleDeleteProject = (id) => {
    setConfirmDialog({ isOpen: true, id });
  };

  const handleConfirmDelete = async () => {
    const { id } = confirmDialog;
    if (!id) return;
    try {
      await deleteProject(id).unwrap();
      setConfirmDialog({ isOpen: false, id: null });
    } catch (err) {
      alert(err?.data?.message || 'Failed to delete project.');
    }
  };

  const columns = [
    { key: 'projectName', label: 'Project Name', sortable: true },
    {
      key: 'customerId',
      label: 'Customer Client',
      render: (val) => (
        <span>
          <strong>{val?.customerName || '—'}</strong>
          {val?.companyName && <span style={{ fontSize: '11px', display: 'block', color: 'var(--color-text-secondary)' }}>{val.companyName}</span>}
        </span>
      ),
    },
    {
      key: 'dimensions',
      label: 'Dimensions',
      render: (_, row) => (
        <span>
          {row.runningFoot > 0 && row.height > 0 ? (
            <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {row.runningFoot} RFT × {row.height} FT
            </span>
          ) : (
            <span style={{ color: 'var(--color-text-secondary)' }}>—</span>
          )}
        </span>
      ),
    },
    { key: 'projectArea', label: 'Area', render: (val) => `${val || 0} SQFT` },
    {
      key: 'perSqftPrice',
      label: 'Rate / SQFT',
      render: (val, row) => (
        <div>
          <span style={{ fontWeight: 600 }}>₹{val || 0}</span>
          <span style={{ fontSize: '10px', display: 'block', color: row.withGst !== false ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>
            {row.withGst !== false ? 'With GST (18%)' : 'Without GST'}
          </span>
        </div>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Project Value',
      render: (val, row) => {
        const total = val || (row.projectArea * (row.perSqftPrice || 0) * (row.withGst !== false ? 1.18 : 1));
        return (
          <strong style={{ color: '#0f172a', fontSize: '13px' }}>
            ₹{Math.round(total || 0).toLocaleString('en-IN')}
          </strong>
        );
      },
    },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    {
      key: 'createdAt',
      label: 'Date Created',
      render: (val) => new Date(val).toLocaleDateString(),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <ActionsDropdown
          actions={[
            { label: 'Manage Sites', onClick: () => navigate(`/projects/${row._id}/sites`), type: 'info' },
            { label: 'Edit Project', onClick: () => handleOpenEdit(row), type: 'primary' },
            { divider: true },
            { label: 'Delete', onClick: () => handleDeleteProject(row._id), type: 'danger' }
          ]}
        />
      ),
    },
  ];

  const calculatedArea = Number(form.projectArea || 0);
  const baseAmount = Math.round((calculatedArea * Number(form.perSqftPrice || 0)) * 100) / 100;
  const gstAmount = form.withGst ? Math.round((baseAmount * (Number(form.gstRate || 18) / 100)) * 100) / 100 : 0;
  const totalAmount = Math.round((baseAmount + gstAmount) * 100) / 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <DataTable
        title="Project Directory"
        columns={columns}
        data={data?.data?.projects || []}
        total={data?.meta?.total || 0}
        page={page}
        limit={limit}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={handleSearch}
        onSort={handleSort}
        isLoading={isLoading}
        filters={
          <div className="filter-group">
            <label className="field-label">Status</label>
            <select
              className="field-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
        }
        actions={
          <button onClick={handleOpenAdd} className="btn btn--primary">
            + Create Project
          </button>
        }
      />

      <FormDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={selectedProject ? 'Edit Project' : 'Create Project'}
        footer={
          <>
            <button onClick={() => setDrawerOpen(false)} className="btn btn--secondary">Cancel</button>
            <button onClick={handleSubmit} className="btn btn--primary">Save</button>
          </>
        }
      >
        {validationErrors.general && <div className="field-error">{validationErrors.general}</div>}

        <div className="field-group">
          <label className="field-label field-label--required">Client Customer</label>
          <select
            className="field-select"
            value={form.customerId}
            onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            disabled={!!selectedProject}
          >
            <option value="">Choose customer...</option>
            {customers
              .filter((c) => c.status === 'active')
              .map((c) => (
                <option key={c._id} value={c._id}>
                  {c.customerName} {c.companyName ? `(${c.companyName})` : ''}
                </option>
              ))}
          </select>
          {validationErrors.customerId && <span className="field-error">{validationErrors.customerId}</span>}
        </div>

        <div className="field-group">
          <label className="field-label field-label--required">Project Name</label>
          <input
            type="text"
            className="field-input"
            value={form.projectName}
            onChange={(e) => setForm({ ...form, projectName: e.target.value })}
            placeholder="e.g. Pune Highway Boundary Wall"
          />
          {validationErrors.projectName && <span className="field-error">{validationErrors.projectName}</span>}
        </div>

        <div className="field-group">
          <label className="field-label">Status</label>
          <select
            className="field-select"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="on_hold">On Hold</option>
          </select>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Running Foot (RFT)</label>
            <input
              type="number"
              className="field-input"
              value={form.runningFoot || ''}
              onChange={(e) => handleDimensionChange('runningFoot', e.target.value)}
              placeholder="e.g. 500"
              min="0"
              step="any"
            />
          </div>
          <div className="field-group">
            <label className="field-label">Height (Feet)</label>
            <input
              type="number"
              className="field-input"
              value={form.height || ''}
              onChange={(e) => handleDimensionChange('height', e.target.value)}
              placeholder="e.g. 6 or 8"
              min="0"
              step="any"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Project Area (SQFT)</label>
            <input
              type="number"
              className="field-input"
              value={form.projectArea || ''}
              onChange={(e) => setForm({ ...form, projectArea: Number(e.target.value) })}
              placeholder="Auto-computed: RFT × Height"
              min="0"
              step="any"
            />
          </div>
          <div className="field-group">
            <label className="field-label">Per SQFT Price (₹)</label>
            <input
              type="number"
              className="field-input"
              value={form.perSqftPrice || ''}
              onChange={(e) => setForm({ ...form, perSqftPrice: Number(e.target.value) })}
              placeholder="e.g. 95"
              min="0"
              step="any"
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Tax Specification</label>
          <div style={{
            display: 'inline-flex',
            background: 'var(--color-background-subtle, #f1f5f9)',
            padding: '4px',
            borderRadius: '10px',
            gap: '4px',
            border: '1px solid #e2e8f0',
            width: '100%'
          }}>
            <button
              type="button"
              onClick={() => setForm({ ...form, withGst: true })}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s',
                background: form.withGst ? 'var(--color-primary, #2563eb)' : 'transparent',
                color: form.withGst ? '#ffffff' : 'var(--color-text-secondary, #64748b)',
                boxShadow: form.withGst ? '0 2px 6px rgba(37,99,235,0.25)' : 'none',
              }}
            >
              With GST (18%)
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, withGst: false })}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s',
                background: !form.withGst ? 'var(--color-primary, #2563eb)' : 'transparent',
                color: !form.withGst ? '#ffffff' : 'var(--color-text-secondary, #64748b)',
                boxShadow: !form.withGst ? '0 2px 6px rgba(37,99,235,0.25)' : 'none',
              }}
            >
              Without GST
            </button>
          </div>
        </div>

        {/* Live Calculation Preview Card */}
        <div style={{
          background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
          border: '1px solid #dbeafe',
          borderRadius: '12px',
          padding: '14px 16px',
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Calculated Project Pricing
            </span>
            <span style={{ fontSize: '11px', color: '#64748b' }}>
              {calculatedArea.toLocaleString('en-IN')} SQFT @ ₹{form.perSqftPrice || 0}/sqft
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '12px' }}>
            <div>
              <span style={{ color: '#64748b' }}>Base Amount: </span>
              <strong style={{ color: '#1e293b' }}>₹{baseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>GST ({form.withGst ? '18%' : '0%'}): </span>
              <strong style={{ color: form.withGst ? '#2563eb' : '#94a3b8' }}>
                {form.withGst ? `₹${gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹0.00'}
              </strong>
            </div>
          </div>
          <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Total Estimated Value:</span>
            <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
              ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Description / Summary</label>
          <textarea
            className="field-textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Scope of work details..."
            rows={4}
          />
        </div>
      </FormDrawer>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Delete Project"
        message="Are you sure you want to delete this project? All associated construction sites, estimations, and BOM specifications will be lost."
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDialog({ isOpen: false, id: null })}
      />
    </div>
  );
};

export default ProjectsPage;
