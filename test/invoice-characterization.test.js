const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

test('invoice prints the HSN GST breakdown and billed total from order pricing', function () {
  const items = [
    { id: 1, name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1 },
    { id: 7, name: 'Pasteurized Table Butter 500g', sku: 'DRY-002', hsn: '0405', price: 260, qty: 1 }
  ];
  const order = { id: 99, items: items, coupon: 'SAVE10' };
  const billed = pricing.computeTotals(items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.equal(printed.subtotal, billed.subtotal);
  assert.equal(printed.discount, billed.discount);
  assert.equal(printed.tax, billed.tax);
  assert.equal(printed.cgst, billed.cgst);
  assert.equal(printed.sgst, billed.sgst);
  assert.equal(printed.total, billed.total);
  assert.deepEqual(printed.rows.map(function (line) { return line.gstPercent; }), [5, 12]);
  assert.deepEqual(printed.rows.map(function (line) { return line.taxable; }), [576, 234]);

  const html = invoice.render(Object.assign({}, order, {
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    total: billed.total
  }));
  assert.match(html, /<td>CGST<\/td>/);
  assert.match(html, /<td>SGST<\/td>/);
  assert.match(html, /₹866\.88/);
});

test('CURRENT BEHAVIOUR: order pricing applies HSN GST to discounted taxable value', function () {
  const items = [
    { id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 1 },
    { id: 2, name: 'Ghee', hsn: '0405', price: 1000, qty: 1 }
  ];

  const totals = pricing.computeTotals(items, '');

  assert.equal(totals.subtotal, 2000);
  assert.equal(totals.discount, 0);
  assert.equal(totals.tax, 170);
  assert.equal(totals.cgst, 85);
  assert.equal(totals.sgst, 85);
  assert.equal(totals.total, 2170);
  assert.deepEqual(totals.lines.map(function (line) { return line.gstPercent; }), [5, 12]);
});

test('invoice uses each stored HSN slab when calculating GST', function () {
  const order = {
    id: 7,
    items: [
      { id: 1, name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 1000, qty: 1 },
      { id: 2, name: 'Ghee', sku: 'DRY-001', hsn: '0405', price: 1000, qty: 1 }
    ],
    coupon: ''
  };

  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(figures.subtotal, 2000);
  assert.equal(figures.tax, 170);
  assert.equal(figures.cgst, 85);
  assert.equal(figures.sgst, 85);
  assert.equal(figures.total, 2170);
  assert.deepEqual(figures.rows.map(function (line) { return line.gstPercent; }), [5, 12]);
});

test('invoice uses the capped coupon discount on post-discount taxable value', function () {
  const items = [{ id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 3 }];
  const ledgerFigures = pricing.computeTotals(items, 'SAVE10');
  const invoiceFigures = invoice.computeInvoiceFigures({ items: items, coupon: 'SAVE10' });

  assert.equal(ledgerFigures.subtotal, 3000);
  assert.equal(ledgerFigures.discount, 150);
  assert.equal(ledgerFigures.tax, 142.5);
  assert.equal(ledgerFigures.total, 2992.5);
  assert.equal(invoiceFigures.tax, 142.5);
  assert.equal(invoiceFigures.discount, 150);
  assert.equal(invoiceFigures.total, 2992.5);
});

test('GST reconciliation matches invoice figures to the stored order ledger figures', function () {
  const items = [{ id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 1 }];
  const totals = pricing.computeTotals(items, '');
  const db = {
    products: [],
    customers: [],
    orders: [{
      id: 8,
      date: '01/01/2024',
      customer: 'In-memory customer',
      status: 'completed',
      items: items,
      coupon: '',
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total
    }]
  };

  const reconciliation = reports.getGstReconciliation(db);

  assert.equal(reconciliation.totalChecked, 1);
  assert.equal(reconciliation.mismatchCount, 0);
  assert.equal(reconciliation.totalDelta, 0);
  assert.equal(reconciliation.rows[0].ledgerTax, 50);
  assert.equal(reconciliation.rows[0].invoiceTax, 50);
  assert.equal(reconciliation.rows[0].ledgerTotal, 1050);
  assert.equal(reconciliation.rows[0].invoiceTotal, 1050);
  assert.equal(reconciliation.rows[0].matched, true);
});
