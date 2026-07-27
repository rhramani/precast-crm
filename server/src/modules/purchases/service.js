const mongoose = require('mongoose');
const Supplier = require('./supplierModel');
const SupplierPayment = require('./supplierPaymentModel');
const PurchaseOrder = require('./model');
const RawMaterial = require('../rawMaterials/model');
const MaterialLedger = require('../rawMaterials/ledgerModel');

const buildMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.ceil(total / limit),
});

// Calculate PO subTotal, taxAmount (18%), and grandTotal
const calculateTotals = (items) => {
  let subTotal = 0;
  let taxAmount = 0;

  const calculatedItems = items.map((item) => {
    const totalAmount = item.quantity * item.purchaseRate;
    subTotal += totalAmount;
    taxAmount += totalAmount * 0.18; // standard 18% tax

    return {
      ...item,
      totalAmount,
    };
  });

  const grandTotal = subTotal + taxAmount;
  return { items: calculatedItems, subTotal, taxAmount, grandTotal };
};

// ────────────────────────────────────────────────────────────
// Suppliers CRUD
// ────────────────────────────────────────────────────────────
const listSuppliers = async ({ page = 1, limit = 10, search, status }) => {
  const filter = {};
  if (search) {
    filter.$or = [
      { supplierName:  { $regex: search, $options: 'i' } },
      { contactPerson: { $regex: search, $options: 'i' } },
      { email:         { $regex: search, $options: 'i' } },
    ];
  }
  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [suppliers, total] = await Promise.all([
    Supplier.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Supplier.countDocuments(filter),
  ]);

  const supplierIds = suppliers.map((s) => s._id);

  // Bulk query POs, Payments, and RawMaterials in parallel
  const [purchaseOrders, supplierPayments, allMaterials] = await Promise.all([
    PurchaseOrder.find({ supplierId: { $in: supplierIds }, status: 'received' }),
    SupplierPayment.find({ supplierId: { $in: supplierIds } }),
    RawMaterial.find({ supplierId: { $in: supplierIds } }),
  ]);

  const materialIds = allMaterials.map((m) => m._id);
  const allLedgers = await MaterialLedger.find({ materialId: { $in: materialIds } });

  // Group ledgers by material ID
  const ledgerTotals = {};
  materialIds.forEach((id) => {
    ledgerTotals[id.toString()] = { inQty: 0, outQty: 0, manualInQty: 0 };
  });
  allLedgers.forEach((entry) => {
    const matIdStr = entry.materialId.toString();
    if (!ledgerTotals[matIdStr]) return;
    if (entry.type === 'in') {
      ledgerTotals[matIdStr].inQty += entry.quantity;
      if (entry.referenceType === 'manual') {
        ledgerTotals[matIdStr].manualInQty += entry.quantity;
      }
    } else if (entry.type === 'out') {
      ledgerTotals[matIdStr].outQty += entry.quantity;
    }
  });

  // Calculate raw material purchases total per supplier (including 18% standard tax)
  const rawMaterialPurchasesBySupplier = {};
  supplierIds.forEach((id) => {
    rawMaterialPurchasesBySupplier[id.toString()] = 0;
  });

  allMaterials.forEach((mat) => {
    const sIdStr = mat.supplierId?.toString();
    if (!sIdStr || rawMaterialPurchasesBySupplier[sIdStr] === undefined) return;

    const matIdStr = mat._id.toString();
    const totals = ledgerTotals[matIdStr] || { inQty: 0, outQty: 0, manualInQty: 0 };

    const initialQty = Math.max(0, mat.currentQuantity - totals.inQty + totals.outQty);
    const manualInQty = totals.manualInQty;
    const totalUnits = initialQty + manualInQty;
    const valueWithTax = totalUnits * (mat.purchaseRate || 0) * 1.18;

    rawMaterialPurchasesBySupplier[sIdStr] += valueWithTax;
  });

  const purchasesBySupplier = {};
  const paymentsBySupplier = {};

  supplierIds.forEach((id) => {
    const idStr = id.toString();
    purchasesBySupplier[idStr] = [];
    paymentsBySupplier[idStr] = [];
  });

  purchaseOrders.forEach((po) => {
    const sId = po.supplierId?.toString();
    if (purchasesBySupplier[sId]) purchasesBySupplier[sId].push(po);
  });

  supplierPayments.forEach((sp) => {
    const sId = sp.supplierId?.toString();
    if (paymentsBySupplier[sId]) paymentsBySupplier[sId].push(sp);
  });

  const suppliersWithTotals = suppliers.map((s) => {
    const idStr = s._id.toString();
    const sPOs = purchasesBySupplier[idStr] || [];
    const poTotal = sPOs.reduce((sum, po) => sum + (po.grandTotal || 0), 0);
    const rmTotal = rawMaterialPurchasesBySupplier[idStr] || 0;
    const totalPurchased = poTotal + rmTotal;

    const sPayments = paymentsBySupplier[idStr] || [];
    const totalPaid = sPayments.reduce((sum, sp) => sum + (sp.amount || 0), 0);
    const pendingPayment = Math.max(0, totalPurchased - totalPaid);

    return {
      ...s.toObject(),
      totalPurchased,
      totalPaid,
      pendingPayment,
      hasPendingPayment: pendingPayment > 0,
    };
  });

  return { suppliers: suppliersWithTotals, meta: buildMeta(Number(page), Number(limit), total) };
};

const createSupplier = async (data) => {
  return await Supplier.create(data);
};

const updateSupplier = async (id, data) => {
  const supplier = await Supplier.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!supplier) {
    const err = new Error('Supplier not found');
    err.statusCode = 404;
    throw err;
  }
  return supplier;
};

// ────────────────────────────────────────────────────────────
// Purchase Orders CRUD
// ────────────────────────────────────────────────────────────
const listOrders = async (branchFilter, { page = 1, limit = 10, search, status }) => {
  const filter = { ...branchFilter };
  if (search) {
    filter.poNumber = { $regex: search, $options: 'i' };
  }
  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    PurchaseOrder.find(filter)
      .populate('supplierId', 'supplierName contactPerson mobileNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    PurchaseOrder.countDocuments(filter),
  ]);

  return { orders, meta: buildMeta(Number(page), Number(limit), total) };
};

const createOrder = async (branchId, userId, data) => {
  // Check supplier exists
  const supplier = await Supplier.findById(data.supplierId);
  if (!supplier) {
    const err = new Error('Supplier not found');
    err.statusCode = 404;
    throw err;
  }

  // Auto-generate PO number sequentially
  const lastPO = await PurchaseOrder.findOne({ branchId }).sort({ poNumber: -1 });
  let suffix = 1;
  if (lastPO && lastPO.poNumber) {
    const match = lastPO.poNumber.match(/\d+$/);
    if (match) {
      suffix = parseInt(match[0], 10) + 1;
    }
  }
  const poNumber = `PO-${String(suffix).padStart(5, '0')}`;

  const { items, subTotal, taxAmount, grandTotal } = calculateTotals(data.items);

  const order = await PurchaseOrder.create({
    branchId,
    supplierId: data.supplierId,
    poNumber,
    items,
    subTotal,
    taxAmount,
    grandTotal,
    status: 'draft',
    expectedDeliveryDate: data.expectedDeliveryDate || null,
    createdBy: userId,
  });

  return order;
};

const getOrder = async (id, branchFilter) => {
  const order = await PurchaseOrder.findOne({ _id: id, ...branchFilter })
    .populate('supplierId')
    .populate('items.materialId', 'materialName materialCode unit currentQuantity');

  if (!order) {
    const err = new Error('Purchase order not found');
    err.statusCode = 404;
    throw err;
  }

  return order;
};

const updateOrder = async (id, branchFilter, data) => {
  const order = await PurchaseOrder.findOne({ _id: id, ...branchFilter });
  if (!order) {
    const err = new Error('Purchase order not found');
    err.statusCode = 404;
    throw err;
  }

  if (order.status === 'received') {
    const err = new Error('Completed/Received purchase orders cannot be modified');
    err.statusCode = 400;
    throw err;
  }

  if (data.items) {
    const { items, subTotal, taxAmount, grandTotal } = calculateTotals(data.items);
    order.items = items;
    order.subTotal = subTotal;
    order.taxAmount = taxAmount;
    order.grandTotal = grandTotal;
  }

  if (data.expectedDeliveryDate) {
    order.expectedDeliveryDate = data.expectedDeliveryDate;
  }

  if (data.status) {
    order.status = data.status;
  }

  await order.save();
  return order;
};

// ────────────────────────────────────────────────────────────
// Receive Order (CRITICAL INVENTORY TRANSACTION)
// ────────────────────────────────────────────────────────────
const receiveOrder = async (id, branchFilter, { remarks }, userId) => {
  const db = mongoose.connection;
  let session = null;

  try {
    session = await db.startSession();
  } catch (e) {
    session = null;
  }

  const executeReceive = async (sess) => {
    const queryOpts = sess ? { session: sess } : {};

    const order = await PurchaseOrder.findOne({ _id: id, ...branchFilter }, null, queryOpts);
    if (!order) {
      const err = new Error('Purchase order not found');
      err.statusCode = 404;
      throw err;
    }

    if (order.status === 'received') {
      const err = new Error('This purchase order has already been received');
      err.statusCode = 400;
      throw err;
    }

    if (order.status === 'cancelled') {
      const err = new Error('Cancelled purchase orders cannot be received');
      err.statusCode = 400;
      throw err;
    }

    // Increment raw material stocks & log movements
    for (const item of order.items) {
      const material = await RawMaterial.findById(item.materialId, null, queryOpts);
      if (!material) {
        const err = new Error(`Raw material associated with PO item not found`);
        err.statusCode = 404;
        throw err;
      }

      material.currentQuantity += item.quantity;
      const balanceAfter = material.currentQuantity;
      await material.save(queryOpts);

      // Ledger entry log
      await MaterialLedger.create(
        [
          {
            branchId: order.branchId,
            materialId: material._id,
            type: 'in',
            quantity: item.quantity,
            referenceType: 'purchase',
            referenceId: order._id,
            balanceAfter,
            remarks: remarks || `Received items from PO #${order.poNumber}`,
            createdBy: userId,
          },
        ],
        queryOpts
      );
    }

    order.status = 'received';
    order.receivedDate = new Date();
    await order.save(queryOpts);

    return order;
  };

  if (session) {
    try {
      session.startTransaction();
      const result = await executeReceive(session);
      await session.commitTransaction();
      session.endSession();
      return result;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  } else {
    return await executeReceive(null);
  }
};

const getSupplier = async (id) => {
  const supplier = await Supplier.findById(id);
  if (!supplier) {
    const err = new Error('Supplier not found');
    err.statusCode = 404;
    throw err;
  }
  return supplier;
};

const computeSupplierOutstanding = async (supplierId) => {
  const receivedPOs = await PurchaseOrder.find({ supplierId, status: 'received' });
  const poTotal = receivedPOs.reduce((sum, po) => sum + (po.grandTotal || 0), 0);

  // Raw materials direct purchases
  const materials = await RawMaterial.find({ supplierId });
  let rmTotal = 0;
  if (materials.length > 0) {
    const materialIds = materials.map((m) => m._id);
    const ledgerEntries = await MaterialLedger.find({ materialId: { $in: materialIds } });

    const ledgerTotals = {};
    materialIds.forEach((id) => {
      ledgerTotals[id.toString()] = { inQty: 0, outQty: 0, manualInQty: 0 };
    });
    ledgerEntries.forEach((entry) => {
      const matIdStr = entry.materialId.toString();
      if (!ledgerTotals[matIdStr]) return;
      if (entry.type === 'in') {
        ledgerTotals[matIdStr].inQty += entry.quantity;
        if (entry.referenceType === 'manual') {
          ledgerTotals[matIdStr].manualInQty += entry.quantity;
        }
      } else if (entry.type === 'out') {
        ledgerTotals[matIdStr].outQty += entry.quantity;
      }
    });

    materials.forEach((mat) => {
      const matIdStr = mat._id.toString();
      const totals = ledgerTotals[matIdStr] || { inQty: 0, outQty: 0, manualInQty: 0 };

      const initialQty = Math.max(0, mat.currentQuantity - totals.inQty + totals.outQty);
      const manualInQty = totals.manualInQty;
      const totalUnits = initialQty + manualInQty;
      const valueWithTax = totalUnits * (mat.purchaseRate || 0) * 1.18;

      rmTotal += valueWithTax;
    });
  }

  const totalPurchased = poTotal + rmTotal;
  const payments = await SupplierPayment.find({ supplierId });
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const pendingPayment = Math.max(0, totalPurchased - totalPaid);
  return { totalPurchased, totalPaid, pendingPayment };
};

const getSupplierOutstanding = async (id) => {
  const supplier = await getSupplier(id);
  const { totalPurchased, totalPaid, pendingPayment } = await computeSupplierOutstanding(id);
  const purchaseOrders = await PurchaseOrder.find({ supplierId: id });

  return {
    supplierId: supplier._id,
    supplierName: supplier.supplierName,
    pendingPayment,
    totalPurchased,
    totalPaid,
    orderCount: purchaseOrders.length,
  };
};

const getSupplierLedger = async (id) => {
  await getSupplier(id);
  const payments = await SupplierPayment.find({ supplierId: id }).sort({ paymentDate: -1 });
  const { totalPurchased, totalPaid, pendingPayment } = await computeSupplierOutstanding(id);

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
    summary: { totalPurchased, totalPaid, pendingPayment },
  };
};

// Supplier Payments CRUD
const listSupplierPayments = async (branchFilter, { page = 1, limit = 10, search, supplierId, startDate, endDate }) => {
  const filter = { ...branchFilter };
  if (search) {
    filter.paymentNumber = { $regex: search, $options: 'i' };
  }
  if (supplierId) {
    filter.supplierId = supplierId;
  }
  if (startDate || endDate) {
    filter.paymentDate = {};
    if (startDate) filter.paymentDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.paymentDate.$lte = end;
    }
  }

  const skip = (page - 1) * limit;

  const [payments, total] = await Promise.all([
    SupplierPayment.find(filter)
      .populate('supplierId', 'supplierName contactPerson mobileNumber')
      .sort({ paymentDate: -1 })
      .skip(skip)
      .limit(Number(limit)),
    SupplierPayment.countDocuments(filter),
  ]);

  return { payments, meta: buildMeta(Number(page), Number(limit), total) };
};

const createSupplierPayment = async (branchId, userId, data) => {
  const db = mongoose.connection;
  let session = null;

  try {
    session = await db.startSession();
  } catch (e) {
    session = null;
  }

  const executePayment = async (sess) => {
    const queryOpts = sess ? { session: sess } : {};

    const supplier = await Supplier.findById(data.supplierId, null, queryOpts);
    if (!supplier) {
      const err = new Error('Supplier mapping is invalid');
      err.statusCode = 404;
      throw err;
    }

    const paymentNumber = data.paymentNumber || `SPAY-${Date.now().toString().slice(-8)}`;

    // Uniqueness check
    const conflict = await SupplierPayment.findOne({ branchId, paymentNumber }, null, queryOpts);
    if (conflict) {
      const err = new Error(`Supplier payment voucher '${paymentNumber}' already exists`);
      err.statusCode = 409;
      throw err;
    }

    // Save payment
    const payment = await SupplierPayment.create(
      [
        {
          branchId,
          supplierId: supplier._id,
          paymentNumber,
          paymentDate: data.paymentDate || new Date(),
          amount: Number(data.amount),
          paymentMethod: data.paymentMethod,
          referenceNumber: data.referenceNumber || '',
          remarks: data.remarks || '',
          createdBy: userId,
        },
      ],
      queryOpts
    );

    const { triggerNotification } = require('../notifications/service');
    await triggerNotification({
      branchId,
      title: 'Supplier Payment Made',
      message: `Paid ₹${Number(data.amount).toLocaleString()} to supplier '${supplier.supplierName}' (Voucher: ${paymentNumber})`,
      type: 'alert',
    });

    return payment[0];
  };

  if (session) {
    try {
      session.startTransaction();
      const result = await executePayment(session);
      await session.commitTransaction();
      session.endSession();
      return result;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  } else {
    return await executePayment(null);
  }
};

const getSupplierPayment = async (id, branchFilter) => {
  const payment = await SupplierPayment.findOne({ _id: id, ...branchFilter }).populate('supplierId');
  if (!payment) {
    const err = new Error('Supplier payment record not found');
    err.statusCode = 404;
    throw err;
  }
  return payment;
};

const updateSupplierPayment = async (id, branchFilter, data) => {
  const payment = await SupplierPayment.findOne({ _id: id, ...branchFilter });
  if (!payment) {
    const err = new Error('Supplier payment record not found');
    err.statusCode = 404;
    throw err;
  }

  if (data.amount !== undefined) payment.amount = Number(data.amount);
  if (data.paymentMethod !== undefined) payment.paymentMethod = data.paymentMethod;
  if (data.paymentDate !== undefined) payment.paymentDate = data.paymentDate;
  if (data.paymentNumber !== undefined && data.paymentNumber.trim() !== '') payment.paymentNumber = data.paymentNumber;
  if (data.referenceNumber !== undefined) payment.referenceNumber = data.referenceNumber;
  if (data.remarks !== undefined) payment.remarks = data.remarks;
  if (data.branchId !== undefined && data.branchId !== '') payment.branchId = data.branchId;

  await payment.save();
  return payment;
};

const deleteSupplierPayment = async (id, branchFilter) => {
  const payment = await SupplierPayment.findOneAndDelete({ _id: id, ...branchFilter });
  if (!payment) {
    const err = new Error('Supplier payment record not found');
    err.statusCode = 404;
    throw err;
  }
  return { success: true };
};

const deleteSupplier = async (id) => {
  // Check if supplier is referenced in any purchase orders
  const references = await PurchaseOrder.findOne({ supplierId: id });
  if (references) {
    const err = new Error('Supplier cannot be deleted because they are referenced in purchase orders');
    err.statusCode = 400;
    throw err;
  }

  const supplier = await Supplier.findByIdAndDelete(id);
  if (!supplier) {
    const err = new Error('Supplier not found');
    err.statusCode = 404;
    throw err;
  }
  return supplier;
};

module.exports = {
  listSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  listOrders,
  createOrder,
  getOrder,
  updateOrder,
  receiveOrder,
  getSupplier,
  getSupplierOutstanding,
  getSupplierLedger,
  listSupplierPayments,
  createSupplierPayment,
  getSupplierPayment,
  updateSupplierPayment,
  deleteSupplierPayment,
};

