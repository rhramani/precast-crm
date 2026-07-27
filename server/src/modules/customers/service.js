const Customer = require('./model');
const Project = require('../projects/model');
const Site = require('../sites/model');
const Quotation = require('../quotations/model');
const Payment = require('../payments/model');
const DistanceCache = require('./distanceCacheModel');
const { getDrivingDistance } = require('../../utils/distance');

const buildMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.ceil(total / limit),
});

const listCustomers = async ({ page = 1, limit = 10, search, status }) => {
  const filter = {};
  if (search) {
    filter.$or = [
      { customerName: { $regex: search, $options: 'i' } },
      { companyName:  { $regex: search, $options: 'i' } },
      { email:        { $regex: search, $options: 'i' } },
    ];
  }
  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Customer.countDocuments(filter),
  ]);

  const customerIds = customers.map((c) => c._id);

  // Bulk query all associated collections in parallel
  const [quotations, payments, projects] = await Promise.all([
    Quotation.find({ customerId: { $in: customerIds }, status: 'accepted' }),
    Payment.find({ customerId: { $in: customerIds } }),
    Project.find({ customerId: { $in: customerIds } }),
  ]);

  const projectIds = projects.map((p) => p._id);
  const sites = await Site.find({ projectId: { $in: projectIds } }).populate('branchId', 'branchName address');

  // Map collections by customerId for O(1) in-memory lookup
  const quotationsByCustomer = {};
  const paymentsByCustomer = {};
  const projectsByCustomer = {};
  const sitesByProject = {};

  customerIds.forEach((id) => {
    const idStr = id.toString();
    quotationsByCustomer[idStr] = [];
    paymentsByCustomer[idStr] = [];
    projectsByCustomer[idStr] = [];
  });

  quotations.forEach((q) => {
    const cId = q.customerId?.toString();
    if (quotationsByCustomer[cId]) quotationsByCustomer[cId].push(q);
  });

  payments.forEach((p) => {
    const cId = p.customerId?.toString();
    if (paymentsByCustomer[cId]) paymentsByCustomer[cId].push(p);
  });

  projects.forEach((proj) => {
    const cId = proj.customerId?.toString();
    if (projectsByCustomer[cId]) projectsByCustomer[cId].push(proj);
  });

  projectIds.forEach((pId) => {
    sitesByProject[pId.toString()] = [];
  });

  sites.forEach((s) => {
    const pId = s.projectId?.toString();
    if (sitesByProject[pId]) sitesByProject[pId].push(s);
  });

  const customersWithPending = customers.map((c) => {
    const idStr = c._id.toString();

    // Outstanding = accepted quotation total − total payments received
    const custQuotations = quotationsByCustomer[idStr] || [];
    const totalContractValue = custQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);

    const custPayments = paymentsByCustomer[idStr] || [];
    const totalPaid = custPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const outstandingAmount = Math.max(0, totalContractValue - totalPaid);

    // Get all sites for projects of this customer
    const custProjects = projectsByCustomer[idStr] || [];
    const sitesList = [];
    custProjects.forEach((proj) => {
      const projSites = sitesByProject[proj._id.toString()] || [];
      sitesList.push(...projSites);
    });

    return {
      ...c.toObject(),
      outstandingAmount,
      totalInvoiced: totalContractValue,
      totalPaid,
      hasPendingPayment: outstandingAmount > 0,
      sitesList,
    };
  });

  return { customers: customersWithPending, meta: buildMeta(Number(page), Number(limit), total) };
};

const createCustomer = async (data) => {
  const customer = await Customer.create(data);
  return customer;
};

const updateCustomer = async (id, data) => {
  const customer = await Customer.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }
  return customer;
};

const getCustomer = async (id) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }
  return customer;
};

// Inline helper: compute outstanding based on accepted quotations and payments
const computeCustomerOutstanding = async (customerId) => {
  const acceptedQuotations = await Quotation.find({ customerId, status: 'accepted' });
  const totalContractValue = acceptedQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
  const payments = await Payment.find({ customerId });
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const outstandingAmount = Math.max(0, totalContractValue - totalPaid);
  return { totalInvoiced: totalContractValue, totalPaid, outstandingAmount };
};

// GET /customers/:id/ledger — returns payment receipts as transactions
const getCustomerLedger = async (id) => {
  await getCustomer(id);
  const payments = await Payment.find({ customerId: id }).sort({ paymentDate: -1 });
  const { totalInvoiced, totalPaid, outstandingAmount } = await computeCustomerOutstanding(id);

  const transactions = payments.map((p) => ({
    _id: p._id,
    paymentNumber: p.paymentNumber,
    date: p.paymentDate,
    amount: p.amount,
    paymentMethod: p.paymentMethod,
    referenceNumber: p.referenceNumber,
    remarks: p.remarks,
  }));

  return {
    transactions,
    summary: { totalInvoiced, totalPaid, outstandingAmount },
  };
};

// GET /customers/:id/outstanding — real outstanding balance
const getCustomerOutstanding = async (id) => {
  const customer = await getCustomer(id);
  const { totalInvoiced, totalPaid, outstandingAmount } = await computeCustomerOutstanding(id);
  const projects = await Project.find({ customerId: id });

  return {
    customerId: customer._id,
    customerName: customer.customerName,
    outstandingAmount,
    totalInvoiced,
    totalPaid,
    creditLimit: customer.creditLimit,
    creditUsedPercent: customer.creditLimit > 0
      ? Math.min(100, Math.round((outstandingAmount / customer.creditLimit) * 100))
      : 0,
    projectCount: projects.length,
  };
};

const deleteCustomer = async (id) => {
  const customer = await Customer.findByIdAndDelete(id);
  if (!customer) {
    const err = new Error('Customer not found');
    err.statusCode = 404;
    throw err;
  }
  return { success: true };
};

const getDistanceBetweenAddresses = async (origin, destination) => {
  if (!origin || !destination) {
    const err = new Error('Origin and destination addresses are required');
    err.statusCode = 400;
    throw err;
  }

  const cleanOrigin = origin.trim();
  const cleanDestination = destination.trim();

  // 1. Check database cache
  const cached = await DistanceCache.findOne({ origin: cleanOrigin, destination: cleanDestination });
  if (cached) {
    return cached.distanceKm;
  }

  // 2. Fetch driving distance from external APIs
  const distanceKm = await getDrivingDistance(cleanOrigin, cleanDestination);
  if (distanceKm === null || distanceKm === undefined) {
    const err = new Error('Could not calculate distance between addresses');
    err.statusCode = 422;
    throw err;
  }

  // 3. Cache the successful result
  await DistanceCache.create({
    origin: cleanOrigin,
    destination: cleanDestination,
    distanceKm,
  }).catch((err) => {
    // Suppress duplicate key error in case of concurrent requests
    if (err.code !== 11000) {
      console.error('DistanceCache write failed:', err);
    }
  });

  return distanceKm;
};

module.exports = {
  listCustomers,
  createCustomer,
  updateCustomer,
  getCustomer,
  getCustomerLedger,
  getCustomerOutstanding,
  deleteCustomer,
  getDistanceBetweenAddresses,
};
