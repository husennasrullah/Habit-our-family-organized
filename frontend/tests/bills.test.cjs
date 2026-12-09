const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const file = path.resolve(__dirname, "../lib/bills.ts");
const mod = new Module(file, module);
mod.paths = Module._nodeModulePaths(path.dirname(file));
mod._compile(
  ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  file,
);
const {
  billToday,
  billDaysLeft,
  billState,
  canPayNow,
  billDueLabel,
  groupBills,
  billSummary,
  upcomingBills,
} = mod.exports;

const bill = (over) => ({
  id: over.name,
  name: "X",
  amount: 100000,
  cycle: "monthly",
  next_due_date: "2026-12-20",
  reminder_days: 3,
  is_active: true,
  last_payment: null,
  ...over,
});
const today = "2026-12-09";

test("today follows Jakarta, not the device clock", () => {
  assert.equal(billToday(new Date("2026-12-08T17:30:00Z")), "2026-12-09");
  assert.equal(billToday(new Date("2026-12-08T16:30:00Z")), "2026-12-08");
});

test("state and labels around the due date", () => {
  assert.equal(billDaysLeft(bill({ next_due_date: "2026-12-10T00:00:00Z" }), today), 1);
  assert.equal(billState(bill({ next_due_date: "2026-12-08" }), today), "overdue");
  assert.equal(billState(bill({ next_due_date: "2026-12-12" }), today), "soon");
  assert.equal(billState(bill({ next_due_date: "2026-12-23" }), today), "soon");
  assert.equal(billState(bill({ next_due_date: "2026-12-24" }), today), "upcoming");
  assert.equal(billState(bill({ is_active: false }), today), "paused");
  assert.equal(
    billState(bill({ next_due_date: "2027-01-05", last_payment: { due_date: "2026-12-05", paid_date: "2026-12-03", amount: 1 } }), today),
    "paid",
  );
  // sudah lunas bulan ini tapi periode berikutnya tinggal ≤14 hari → kembali perlu dibayar
  assert.equal(
    billState(bill({ next_due_date: "2027-01-05", last_payment: { due_date: "2026-12-05", paid_date: "2026-12-03", amount: 1 } }), "2026-12-25"),
    "soon",
  );
  assert.equal(canPayNow(bill({ next_due_date: "2026-12-23" }), today), true);
  assert.equal(canPayNow(bill({ next_due_date: "2026-12-24" }), today), false);
  assert.equal(canPayNow(bill({ next_due_date: "2026-12-01", is_active: false }), today), false);
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-09" }), today), "Jatuh tempo hari ini");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-10" }), today), "Jatuh tempo besok");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-08" }), today), "Terlambat sejak kemarin");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-01" }), today), "Terlambat 8 hari");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-29" }), today), "20 hari lagi");
});

test("grouping, summary and dashboard list", () => {
  const bills = [
    bill({ name: "PLN", next_due_date: "2026-12-10", amount: 450000 }),
    bill({ name: "BPJS", next_due_date: "2026-12-05", amount: 150000,
      paid_this_month: 300000, paid_this_month_count: 2 }),
    bill({ name: "SPP", next_due_date: "2027-01-28", amount: 900000,
      last_payment: { due_date: "2026-12-28", paid_date: "2026-12-03", amount: 900000 },
      paid_this_month: 900000, paid_this_month_count: 1 }),
    bill({ name: "Pajak", next_due_date: "2027-03-15", cycle: "yearly", amount: 300000 }),
    bill({ name: "Netflix", is_active: false, next_due_date: "2026-12-01" }),
  ];
  const g = groupBills(bills, today);
  assert.deepEqual(
    [g.attention, g.paid, g.upcoming, g.paused].map((l) => l.map((b) => b.name)),
    [["BPJS", "PLN"], ["SPP"], ["Pajak"], ["Netflix"]],
  );
  assert.deepEqual(billSummary(bills, today), {
    dueCount: 2,
    dueTotal: 600000,
    overdueCount: 1,
    overdueTotal: 150000,
    paidCount: 3,
    paidTotal: 1200000,
  });
  assert.deepEqual(upcomingBills(bills, today).map((b) => b.name), ["BPJS", "PLN"]);
});
