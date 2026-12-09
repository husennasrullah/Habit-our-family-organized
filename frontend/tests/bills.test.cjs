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
  assert.equal(billState(bill({ next_due_date: "2026-12-20", reminder_days: 14 }), today), "soon");
  assert.equal(billState(bill({ next_due_date: "2026-12-20" }), today), "upcoming");
  assert.equal(billState(bill({ is_active: false }), today), "paused");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-09" }), today), "Jatuh tempo hari ini");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-10" }), today), "Jatuh tempo besok");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-08" }), today), "Terlambat sejak kemarin");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-01" }), today), "Terlambat 8 hari");
  assert.equal(billDueLabel(bill({ next_due_date: "2026-12-29" }), today), "20 hari lagi");
});

test("grouping, summary and dashboard list", () => {
  const bills = [
    bill({ name: "PLN", next_due_date: "2026-12-10", amount: 450000 }),
    bill({ name: "BPJS", next_due_date: "2026-12-05", amount: 150000 }),
    bill({ name: "SPP", next_due_date: "2027-01-05", amount: 900000,
      last_payment: { paid_date: "2026-12-03", amount: 900000 } }),
    bill({ name: "Netflix", is_active: false, next_due_date: "2026-12-01" }),
  ];
  const g = groupBills(bills, today);
  assert.deepEqual(
    [g.overdue, g.soon, g.upcoming, g.paused].map((l) => l.map((b) => b.name)),
    [["BPJS"], ["PLN"], ["SPP"], ["Netflix"]],
  );
  assert.deepEqual(billSummary(bills, today), {
    unpaidCount: 2,
    unpaidTotal: 600000,
    overdueCount: 1,
    overdueTotal: 150000,
    paidCount: 1,
    paidTotal: 900000,
  });
  assert.deepEqual(upcomingBills(bills, today).map((b) => b.name), ["BPJS", "PLN"]);
});
