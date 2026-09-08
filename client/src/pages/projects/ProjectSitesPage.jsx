import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  useGetProjectSitesQuery,
  useGetProjectQuery,
  useCreateSiteMutation,
  useUpdateSiteMutation,
  useUpdateSiteStatusMutation,
  useDeleteSiteMutation,
} from '../../store/api/projectApi';
import { useGetBranchesQuery } from '../../store/api/branchApi';
import { selectCurrentRole, selectCurrentBranchId } from '../../store/slices/authSlice';
import { useGetWallTemplatesQuery } from '../../store/api/wallTemplateApi';
import DataTable from '../../components/ui/DataTable';
import { Home, Layers, DollarSign } from 'lucide-react';
import FormDrawer from '../../components/ui/FormDrawer';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ActionsDropdown from '../../components/ui/ActionsDropdown';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input/max';
import 'react-phone-number-input/style.css';
import { restrictPhoneNumber } from '../../utils/phoneUtils';

const prettifyCategory = (cat) => {
  if (!cat) return '';
  if (typeof cat === 'object') return cat.name || '';
  return cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const ProjectSitesPage = () => {
  const { id: projectId } = useParams();
  const navigate = useNavigate();
  const userRole = useSelector(selectCurrentRole);
  const userBranchId = useSelector(selectCurrentBranchId);

  // Queries
  const { data: projectRes } = useGetProjectQuery(projectId);
  const { data: sitesRes, isLoading } = useGetProjectSitesQuery(projectId);
  const { data: branchData } = useGetBranchesQuery({ limit: 100 });
  const { data: templatesRes } = useGetWallTemplatesQuery({});
  
  const project = projectRes?.data?.project;
  const sites = sitesRes?.data?.sites || [];
  const branches = branchData?.data?.branches || [];
  const templatesList = templatesRes?.data?.templates || [];

  // Mutations
  const [createSite] = useCreateSiteMutation();
  const [updateSite] = useUpdateSiteMutation();
  const [updateStatus] = useUpdateSiteStatusMutation();
  const [deleteSite] = useDeleteSiteMutation();

  // Dialog States
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, id: null });

  const handleDeleteSite = (id) => {
    setConfirmDialog({ isOpen: true, id });
  };

  const handleConfirmDelete = async () => {
    const { id } = confirmDialog;
    try {
      await deleteSite(id).unwrap();
      setConfirmDialog({ isOpen: false, id: null });
    } catch (err) {
      alert(err?.data?.message || 'Failed to delete site.');
    }
  };

  // Drawer States
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSite, setSelectedSite] = useState(null);
  const [form, setForm] = useState({
    siteName: '',
    siteAddress: '',
    siteEngineer: '',
    contactNumber: '',
    startDate: '',
    endDate: '',
    runningFoot: 0,
    height: 0,
    siteArea: 0,
    perSqftPrice: 0,
    withGst: true,
    gstRate: 18,
    branchId: '',
    wallTemplateId: '',
    transportRatePerTrip: 0,
    labourRatePerManDay: 0,
    panelSellingPrice: 0,
    poleSellingPrice: 0,
    beamSellingPrice: 0,
    topBeamSellingPrice: 0,
    cementRate: 0,
    steelRate: 0,
    aggregateRate: 0,
  });

  const [validationErrors, setValidationErrors] = useState({});
  const [siteContactCountry, setSiteContactCountry] = useState('IN');

  const handleDimensionChange = (field, val) => {
    const num = val === '' ? '' : Number(val);
    const updated = { ...form, [field]: num };
    const rf = field === 'runningFoot' ? Number(num || 0) : Number(form.runningFoot || 0);
    const ht = field === 'height' ? Number(num || 0) : Number(form.height || 0);
    if (rf > 0 && ht > 0) {
      updated.siteArea = Math.round(rf * ht * 100) / 100;
    }
    setForm(updated);
  };

  const handleOpenAdd = () => {
    setSelectedSite(null);
    setForm({
      siteName: '',
      siteAddress: '',
      siteEngineer: '',
      contactNumber: '',
      startDate: '',
      endDate: '',
      runningFoot: 0,
      height: project?.height || 0,
      siteArea: 0,
      perSqftPrice: project?.perSqftPrice || 0,
      withGst: project?.withGst !== undefined ? project.withGst : true,
      gstRate: 18,
      branchId: userRole === 'super_admin' ? '' : userBranchId || '',
      wallTemplateId: '',
      transportRatePerTrip: 0,
      labourRatePerManDay: 0,
      panelSellingPrice: 0,
      poleSellingPrice: 0,
      beamSellingPrice: 0,
      topBeamSellingPrice: 0,
      cementRate: 0,
      steelRate: 0,
      aggregateRate: 0,
    });
    setSiteContactCountry('IN');
    setValidationErrors({});
    setDrawerOpen(true);
  };

  const handleOpenEdit = (site) => {
    setSelectedSite(site);
    setForm({
      siteName: site.siteName || '',
      siteAddress: site.siteAddress || '',
      siteEngineer: site.siteEngineer || '',
      contactNumber: site.contactNumber || '',
      startDate: site.startDate ? site.startDate.split('T')[0] : '',
      endDate: site.endDate ? site.endDate.split('T')[0] : '',
      runningFoot: site.runningFoot || 0,
      height: site.height || 0,
      siteArea: site.siteArea || 0,
      perSqftPrice: site.perSqftPrice || 0,
      withGst: site.withGst !== undefined ? site.withGst : true,
      gstRate: site.gstRate || 18,
      branchId: site.branchId?._id || site.branchId || '',
      wallTemplateId: site.wallTemplateId?._id || site.wallTemplateId || '',
      transportRatePerTrip: site.transportRatePerTrip ?? 0,
      labourRatePerManDay: site.labourRatePerManDay ?? 0,
      panelSellingPrice: site.panelSellingPrice ?? 0,
      poleSellingPrice: site.poleSellingPrice ?? 0,
      beamSellingPrice: site.beamSellingPrice ?? 0,
      topBeamSellingPrice: site.topBeamSellingPrice ?? 0,
      cementRate: site.cementRate ?? 0,
      steelRate: site.steelRate ?? 0,
      aggregateRate: site.aggregateRate ?? 0,
    });
    setValidationErrors({});
    setDrawerOpen(true);
  };

  const handleStatusToggle = async (site) => {
    const statuses = ['planned', 'in_progress', 'completed', 'on_hold'];
    const currentIdx = statuses.indexOf(site.status);
    const nextStatus = statuses[(currentIdx + 1) % statuses.length];

    try {
      await updateStatus({ id: site._id, projectId, status: nextStatus }).unwrap();
    } catch (err) {
      alert(err?.data?.message || 'Failed to update site status');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationErrors({});

    const errors = {};
    if (!form.siteName.trim()) errors.siteName = 'Site name is required';
    if (userRole === 'super_admin' && !form.branchId) errors.branchId = 'Branch assignment is required';
    if (form.contactNumber && !isValidPhoneNumber(form.contactNumber)) {
      errors.contactNumber = 'Please enter a valid contact number for the selected country';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      const payload = {
        projectId,
        siteName: form.siteName,
        siteAddress: form.siteAddress || undefined,
        siteEngineer: form.siteEngineer || undefined,
        contactNumber: form.contactNumber || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        runningFoot: Number(form.runningFoot || 0),
        height: Number(form.height || 0),
        siteArea: Number(form.siteArea || 0),
        perSqftPrice: Number(form.perSqftPrice || 0),
        withGst: Boolean(form.withGst),
        gstRate: Number(form.gstRate || 18),
        branchId: form.branchId || undefined,
        wallTemplateId: form.wallTemplateId || undefined,
        transportRatePerTrip: Number(form.transportRatePerTrip ?? 3500),
        labourRatePerManDay: Number(form.labourRatePerManDay ?? 800),
        panelSellingPrice: Number(form.panelSellingPrice || 0),
        poleSellingPrice: Number(form.poleSellingPrice || 0),
        beamSellingPrice: Number(form.beamSellingPrice || 0),
        topBeamSellingPrice: Number(form.topBeamSellingPrice || 0),
        cementRate: Number(form.cementRate || 0),
        steelRate: Number(form.steelRate || 0),
        aggregateRate: Number(form.aggregateRate || 0),
      };

      if (selectedSite) {
        await updateSite({ id: selectedSite._id, projectId, ...payload }).unwrap();
      } else {
        await createSite(payload).unwrap();
      }
      setDrawerOpen(false);
    } catch (err) {
      setValidationErrors({ general: err?.data?.message || 'Save operation failed.' });
    }
  };

  const columns = [
    { key: 'siteName', label: 'Site Name' },
    { key: 'siteAddress', label: 'Location' },
    { key: 'wallTemplateId', label: 'Wall Template', render: (val) => val?.name || '—' },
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
    { key: 'siteArea', label: 'Wall Area', render: (val) => `${val || 0} SQFT` },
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
      label: 'Total Value',
      render: (val, row) => {
        const total = val || (row.siteArea * (row.perSqftPrice || 0) * (row.withGst !== false ? 1.18 : 1));
        return (
          <strong style={{ color: '#0f172a', fontSize: '13px' }}>
            ₹{Math.round(total || 0).toLocaleString('en-IN')}
          </strong>
        );
      },
    },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    {
      key: 'dates',
      label: 'Dates (Start / End)',
      render: (_, row) => (
        <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
          {row.startDate ? new Date(row.startDate).toLocaleDateString() : '—'} /{' '}
          {row.endDate ? new Date(row.endDate).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <ActionsDropdown
          actions={[
            { label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Home size={14} /> Site Dashboard</span>, onClick: () => navigate(`/sites/${row._id}`), type: 'info' },
            { label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Layers size={14} /> Calc Requirements</span>, onClick: () => navigate(`/sites/${row._id}/requirement-calculator`), type: 'primary' },
            { divider: true },
            { label: 'Edit Site', onClick: () => handleOpenEdit(row), type: 'primary' },
            { label: 'Next Status', onClick: () => handleStatusToggle(row), type: 'success' },
            { divider: true },
            { label: 'Delete', onClick: () => handleDeleteSite(row._id), type: 'danger' }
          ]}
        />
      ),
    },
  ];

  const calculatedArea = Number(form.siteArea || 0);
  const baseAmount = Math.round((calculatedArea * Number(form.perSqftPrice || 0)) * 100) / 100;
  const gstAmount = form.withGst ? Math.round((baseAmount * (Number(form.gstRate || 18) / 100)) * 100) / 100 : 0;
  const totalAmount = Math.round((baseAmount + gstAmount) * 100) / 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          onClick={() => navigate('/projects')}
          className="btn btn--secondary"
          style={{ padding: '6px 12px' }}
        >
          ← Back to Projects
        </button>
        <div>
          <h1 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--font-semibold)', margin: 0 }}>
            Project Sites List
          </h1>
          {project && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
              <p style={{ color: 'var(--color-text-secondary)', margin: 0, fontSize: 'var(--text-sm)' }}>
                Project: <strong>{project.projectName}</strong> | Client: <strong>{project.customerId?.customerName}</strong>
              </p>
              {(project.runningFoot > 0 || project.perSqftPrice > 0 || project.totalAmount > 0) && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {project.runningFoot > 0 && (
                    <span className="badge badge--info" style={{ fontSize: '11px', padding: '3px 8px' }}>
                      📐 {project.runningFoot} RFT × {project.height || 0} FT ({project.projectArea || 0} SQFT)
                    </span>
                  )}
                  {project.perSqftPrice > 0 && (
                    <span className="badge badge--neutral" style={{ fontSize: '11px', padding: '3px 8px' }}>
                      ₹{project.perSqftPrice}/SQFT ({project.withGst !== false ? 'With GST' : 'Without GST'})
                    </span>
                  )}
                  {project.totalAmount > 0 && (
                    <span className="badge badge--success" style={{ fontSize: '11px', padding: '3px 8px', fontWeight: 600 }}>
                      Project Value: ₹{project.totalAmount.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={sites}
        isLoading={isLoading}
        limit={100}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        total={sites.length}
        actions={
          <button onClick={handleOpenAdd} className="btn btn--primary">
            + Add Project Site
          </button>
        }
      />

      <FormDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={selectedSite ? 'Edit Project Site' : 'Add Project Site'}
        footer={
          <>
            <button onClick={() => setDrawerOpen(false)} className="btn btn--secondary">Cancel</button>
            <button onClick={handleSubmit} className="btn btn--primary">Save</button>
          </>
        }
      >
        {validationErrors.general && <div className="field-error">{validationErrors.general}</div>}

        <div className="field-group">
          <label className="field-label field-label--required">Site Name</label>
          <input
            type="text"
            className="field-input"
            value={form.siteName}
            onChange={(e) => setForm({ ...form, siteName: e.target.value })}
            placeholder="e.g. Phase 1 Laying Area"
          />
          {validationErrors.siteName && <span className="field-error">{validationErrors.siteName}</span>}
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Site Engineer</label>
            <input
              type="text"
              className="field-input"
              value={form.siteEngineer}
              onChange={(e) => setForm({ ...form, siteEngineer: e.target.value })}
              placeholder="e.g. Ramesh K."
            />
          </div>
          <div className="field-group">
            <label className="field-label">Contact Number</label>
            <PhoneInput
              placeholder="Engineer mobile"
              value={form.contactNumber}
              onChange={(val) => setForm({ ...form, contactNumber: restrictPhoneNumber(val || '', siteContactCountry) })}
              onCountryChange={setSiteContactCountry}
              defaultCountry="IN"
              international
              limitMaxLength
            />
            {validationErrors.contactNumber && <span className="field-error">{validationErrors.contactNumber}</span>}
          </div>
        </div>

        <div className="form-row">
          <div className="field-group">
            <label className="field-label">Target Start Date</label>
            <input
              type="date"
              className="field-input"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Target End Date</label>
            <input
              type="date"
              className="field-input"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>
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
            <label className="field-label">Wall Area (SQFT)</label>
            <input
              type="number"
              className="field-input"
              value={form.siteArea || ''}
              onChange={(e) => setForm({ ...form, siteArea: Number(e.target.value) })}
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
              Calculated Site Pricing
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

        {userRole === 'super_admin' && (
          <div className="field-group">
            <label className="field-label field-label--required">Branch Assignment</label>
            <select
              className="field-select"
              value={form.branchId}
              onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              disabled={!!selectedSite}
            >
              <option value="">Select Branch...</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>{b.branchName}</option>
              ))}
            </select>
            {validationErrors.branchId && <span className="field-error">{validationErrors.branchId}</span>}
          </div>
        )}

        <div className="field-group">
          <label className="field-label">Wall Template Category</label>
          <select
            className="field-select"
            value={form.wallTemplateId}
            onChange={(e) => setForm({ ...form, wallTemplateId: e.target.value })}
          >
            <option value="">Select Template...</option>
            {templatesList.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} {t.category ? `(${prettifyCategory(t.category)})` : ''}
              </option>
            ))}
          </select>
        </div>



        <div className="field-group">
          <label className="field-label">Site Address / Landmark</label>
          <textarea
            className="field-textarea"
            value={form.siteAddress}
            onChange={(e) => setForm({ ...form, siteAddress: e.target.value })}
            placeholder="Complete site coordinates/location details..."
            rows={3}
          />
        </div>
      </FormDrawer>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Delete Project Site"
        message="Are you sure you want to delete this project site? This action is permanent and all associated requirement calculations will be deleted."
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDialog({ isOpen: false, id: null })}
      />
    </div>
  );
};

export default ProjectSitesPage;
