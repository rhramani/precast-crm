const express = require('express');
const router = express.Router();
const controller = require('./controller');
const { protect } = require('../../middlewares/auth');
const { branchScope } = require('../../middlewares/branchScope');
const {
  createSupplierSchema,
  updateSupplierSchema,
  createPoSchema,
  updatePoSchema,
  receivePoSchema,
  createSupplierPaymentSchema,
  updateSupplierPaymentSchema,
  validate,
} = require('./validation');

router.use(protect);

// Suppliers
router.get('/suppliers',         controller.listSuppliers);
router.post('/suppliers',        validate(createSupplierSchema), controller.createSupplier);
router.get('/suppliers/:id',     controller.getOneSupplier);
router.put('/suppliers/:id',     validate(updateSupplierSchema), controller.updateSupplier);
router.delete('/suppliers/:id',  controller.deleteSupplier);
router.get('/suppliers/:id/ledger', controller.getSupplierLedger);
router.get('/suppliers/:id/outstanding', controller.getSupplierOutstanding);

// Supplier Payments
router.get('/payments',          branchScope, controller.listSupplierPayments);
router.post('/payments',         validate(createSupplierPaymentSchema), controller.createSupplierPayment);
router.get('/payments/:id',      branchScope, controller.getSupplierPayment);
router.put('/payments/:id',      branchScope, validate(updateSupplierPaymentSchema), controller.updateSupplierPayment);
router.delete('/payments/:id',   branchScope, controller.deleteSupplierPayment);

// Purchase Orders
router.get('/orders',            branchScope, controller.listOrders);
router.post('/orders',           validate(createPoSchema), controller.createOrder);
router.get('/orders/:id',        branchScope, controller.getOneOrder);
router.put('/orders/:id',        branchScope, validate(updatePoSchema), controller.updateOrder);
router.post('/orders/:id/receive', branchScope, validate(receivePoSchema), controller.receiveOrder);

module.exports = router;
