const mongoose = require('mongoose');

const siteSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch ID is required'],
    },
    siteName: {
      type: String,
      required: [true, 'Site name is required'],
      trim: true,
    },
    siteAddress: {
      type: String,
      trim: true,
      default: '',
    },
    siteEngineer: {
      type: String,
      trim: true,
      default: '',
    },
    contactNumber: {
      type: String,
      trim: true,
      default: '',
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    runningFoot: {
      type: Number,
      default: 0,
      min: [0, 'Running foot cannot be negative'],
    },
    height: {
      type: Number,
      default: 0,
      min: [0, 'Height cannot be negative'],
    },
    siteArea: {
      type: Number,
      default: 0,
      min: [0, 'Site area cannot be negative'],
    },
    perSqftPrice: {
      type: Number,
      default: 0,
      min: [0, 'Per SQFT price cannot be negative'],
    },
    withGst: {
      type: Boolean,
      default: true,
    },
    gstRate: {
      type: Number,
      default: 18,
      min: [0, 'GST rate cannot be negative'],
    },
    gstAmount: {
      type: Number,
      default: 0,
      min: [0, 'GST amount cannot be negative'],
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: [0, 'Total amount cannot be negative'],
    },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'completed', 'on_hold'],
      default: 'planned',
    },
    wallTemplateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WallCategoryTemplate',
      default: null,
    },
    transportRatePerTrip: {
      type: Number,
      default: 0,
      min: [0, 'Transport rate cannot be negative'],
    },
    labourRatePerManDay: {
      type: Number,
      default: 0,
      min: [0, 'Labour rate cannot be negative'],
    },
    panelSellingPrice: { type: Number, default: 0 },
    poleSellingPrice: { type: Number, default: 0 },
    beamSellingPrice: { type: Number, default: 0 },
    topBeamSellingPrice: { type: Number, default: 0 },
    cementRate: { type: Number, default: 0 },
    steelRate: { type: Number, default: 0 },
    aggregateRate: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Site', siteSchema);
