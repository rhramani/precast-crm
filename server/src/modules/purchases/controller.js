const purchaseService = require('./service');

// Suppliers
const listSuppliers = async (req, res) => {
  const { page, limit, search, status } = req.query;
  const result = await purchaseService.listSuppliers({ page, limit, search, status });
  res.json({ success: true, data: { suppliers: result.suppliers }, meta: result.meta });
};

const createSupplier = async (req, res) => {
  const supplier = await purchaseService.createSupplier(req.body);
  res.status(201).json({ success: true, message: 'Supplier created successfully', data: { supplier } });
};

const updateSupplier = async (req, res) => {
  const supplier = await purchaseService.updateSupplier(req.params.id, req.body);
  res.json({ success: true, message: 'Supplier updated successfully', data: { supplier } });
};

// Purchase Orders
const listOrders = async (req, res) => {
  const { page, limit, search, status } = req.query;
  const result = await purchaseService.listOrders(req.branchFilter, { page, limit, search, status });
  res.json({ success: true, data: { orders: result.orders }, meta: result.meta });
};

const createOrder = async (req, res) => {
  const branchId = req.user.role === 'super_admin'
    ? (req.body.branchId || req.user.branchId)
    : req.user.branchId;

  if (!branchId) {
    const err = new Error('Branch assignment is required to create a purchase order');
    err.statusCode = 400;
    throw err;
  }

  const order = await purchaseService.createOrder(branchId, req.user.userId, req.body);
  res.status(201).json({ success: true, message: 'Purchase order created', data: { order } });
};

const getOneOrder = async (req, res) => {
  const order = await purchaseService.getOrder(req.params.id, req.branchFilter);
  res.json({ success: true, data: { order } });
};

const updateOrder = async (req, res) => {
  const order = await purchaseService.updateOrder(req.params.id, req.branchFilter, req.body);
  res.json({ success: true, message: 'Purchase order updated', data: { order } });
};

const receiveOrder = async (req, res) => {
  const order = await purchaseService.receiveOrder(req.params.id, req.branchFilter, req.body, req.user.userId);
  res.json({ success: true, message: 'Purchase order goods received. Inventory updated.', data: { order } });
};

const deleteSupplier = async (req, res) => {
  await purchaseService.deleteSupplier(req.params.id);
  res.json({ success: true, message: 'Supplier deleted successfully' });
};

const getOneSupplier = async (req, res) => {
  const supplier = await purchaseService.getSupplier(req.params.id);
  res.json({ success: true, data: { supplier } });
};

const getSupplierLedger = async (req, res) => {
  const ledger = await purchaseService.getSupplierLedger(req.params.id);
  res.json({ success: true, data: ledger });
};

const getSupplierOutstanding = async (req, res) => {
  const outstanding = await purchaseService.getSupplierOutstanding(req.params.id);
  res.json({ success: true, data: outstanding });
};

const listSupplierPayments = async (req, res) => {
  const { page, limit, search, supplierId, startDate, endDate } = req.query;
  const result = await purchaseService.listSupplierPayments(req.branchFilter, {
    page,
    limit,
    search,
    supplierId,
    startDate,
    endDate,
  });
  res.json({ success: true, data: { payments: result.payments }, meta: result.meta });
};

const createSupplierPayment = async (req, res) => {
  const branchId = req.user.role === 'super_admin'
    ? (req.body.branchId || req.user.branchId)
    : req.user.branchId;

  if (!branchId) {
    const err = new Error('Branch assignment is required to register a supplier payment');
    err.statusCode = 400;
    throw err;
  }

  const payment = await purchaseService.createSupplierPayment(branchId, req.user.userId, req.body);
  res.status(201).json({ success: true, message: 'Supplier payment registered successfully', data: { payment } });
};

const getSupplierPayment = async (req, res) => {
  const payment = await purchaseService.getSupplierPayment(req.params.id, req.branchFilter);
  res.json({ success: true, data: { payment } });
};

const updateSupplierPayment = async (req, res) => {
  const branchId = req.user.role === 'super_admin'
    ? (req.body.branchId || req.user.branchId)
    : req.user.branchId;

  const data = {
    ...req.body,
    branchId,
  };

  const payment = await purchaseService.updateSupplierPayment(req.params.id, req.branchFilter, data);
  res.json({ success: true, message: 'Supplier payment updated successfully', data: { payment } });
};

const deleteSupplierPayment = async (req, res) => {
  await purchaseService.deleteSupplierPayment(req.params.id, req.branchFilter);
  res.json({ success: true, message: 'Supplier payment deleted successfully' });
};

module.exports = {
  listSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  listOrders,
  createOrder,
  getOneOrder,
  updateOrder,
  receiveOrder,
  getOneSupplier,
  getSupplierLedger,
  getSupplierOutstanding,
  listSupplierPayments,
  createSupplierPayment,
  getSupplierPayment,
  updateSupplierPayment,
  deleteSupplierPayment,
};

