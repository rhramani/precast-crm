const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required'],
    },
    projectName: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'completed', 'on_hold'],
      default: 'planned',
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
    projectArea: {
      type: Number,
      default: 0,
      min: [0, 'Project area cannot be negative'],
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
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
