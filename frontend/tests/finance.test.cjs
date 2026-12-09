const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const Module = require("node:module");
const path = require("node:path");
const filename = path.resolve(__dirname, "../lib/finance.ts");
const mod = new Module(filename, module);
mod._compile(
  ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  filename,
);
const { financeOverview } = mod.exports;
test("budget remainder includes expenses without a category allocation", () => {
  const result = financeOverview(
    [{ category: "Makanan", amount: 100 }],
    [
      { category: "Makanan", total: 70 },
      { category: "Kesehatan", total: 50 },
    ],
  );
  assert.equal(result.allocated, 100);
  assert.equal(result.spent, 120);
  assert.equal(result.remaining, -20);
  assert.deepEqual(
    result.unallocated.map((c) => c.category),
    ["Kesehatan"],
  );
});
test("empty budgets are not fabricated and fractional currency stays accurate", () => {
  assert.deepEqual(financeOverview([], []), {
    allocated: 0,
    spent: 0,
    remaining: 0,
    unallocated: [],
  });
  assert.equal(
    financeOverview(
      [{ category: "A", amount: 0.3 }],
      [{ category: "A", total: 0.2 }],
    ).remaining,
    0.1,
  );
});

test("local date in Jakarta stays today when the UTC date is still yesterday", () => {
  const old = process.env.TZ;
  process.env.TZ = "Asia/Jakarta";
  try {
    const file = path.resolve(__dirname, "../lib/dashboard.ts"),
      localMod = new Module(file, module);
    localMod._compile(
      ts.transpileModule(fs.readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS },
      }).outputText,
      file,
    );
    const nearMidnight = new Date("2026-11-12T17:30:00Z");
    assert.equal(localMod.exports.localDateKey(nearMidnight), "2026-11-13");
    assert.equal(nearMidnight.toISOString().slice(0, 10), "2026-11-12");
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});

test("finance is limited to adult roles, matching the backend", () => {
  const { canManageFinance } = mod.exports;
  assert.equal(canManageFinance("admin"), true);
  assert.equal(canManageFinance("member"), true);
  assert.equal(canManageFinance("child"), false);
  assert.equal(canManageFinance("view_only"), false);
  assert.equal(canManageFinance(undefined), false);
});

test("rupiah input parses Indonesian separators", () => {
  const { parseMoneyInput, reformatMoneyInput, formatMoneyInput } = mod.exports;
  assert.equal(parseMoneyInput("1.500.000"), 1500000);
  assert.equal(parseMoneyInput("Rp 25.000,5"), 25000.5);
  assert.equal(parseMoneyInput("12,75"), 12.75);
  assert.equal(parseMoneyInput("007"), 7);
  assert.equal(parseMoneyInput(""), null);
  assert.equal(parseMoneyInput("1,234"), null);
  assert.equal(parseMoneyInput("abc"), null);
  assert.equal(reformatMoneyInput("1500000"), "1.500.000");
  assert.equal(reformatMoneyInput("1.500.0001"), "15.000.001");
  assert.equal(reformatMoneyInput("2500,"), "2.500,");
  assert.equal(reformatMoneyInput("2500,567"), "2.500,56");
  assert.equal(reformatMoneyInput(",5"), "0,5");
  assert.equal(reformatMoneyInput("Rp"), "");
  assert.equal(formatMoneyInput(1500000), "1.500.000");
  assert.equal(formatMoneyInput(null), "");
});

test("limit rows put over-budget first and keep unlimited categories", () => {
  const { limitRows } = mod.exports;
  const rows = limitRows(
    [
      { id: "a", category: "Makan", amount: 100 },
      { id: "b", category: "Transport", amount: 100 },
      { id: "c", category: "Sekolah", amount: 100 },
    ],
    [
      { category: "Makan", total: 50, count: 2 },
      { category: "Transport", total: 120, count: 1 },
      { category: "Sekolah", total: 85, count: 1 },
      { category: "Hiburan", total: 30, count: 1 },
    ],
  );
  assert.deepEqual(
    rows.map((r) => [r.category, r.status, r.percent]),
    [
      ["Transport", "over", 120],
      ["Sekolah", "warn", 85],
      ["Makan", "ok", 50],
      ["Hiburan", "none", 0],
    ],
  );
});

test("transactions merge, sort and group by local day", () => {
  const { mergeTransactions, groupByDay, monthBalance } = mod.exports;
  const list = mergeTransactions(
    [
      { id: "e1", date: "2026-12-08T00:00:00Z", amount: 20000, category: "Makan", description: "", created_at: "2026-12-08T05:00:00Z" },
      { id: "e2", date: "2026-12-09", amount: 15000.5, category: "Transport", description: "Ojek", created_at: "2026-12-09T01:00:00Z" },
    ],
    [
      { id: "i1", date: "2026-12-09T00:00:00Z", amount: 5000000, category: "Gaji", description: "", created_at: "2026-12-09T02:00:00Z" },
    ],
  );
  assert.deepEqual(list.map((t) => t.id), ["i1", "e2", "e1"]);
  const days = groupByDay(list, "2026-12-09");
  assert.deepEqual(
    days.map((d) => [d.label, d.income, d.expense, d.items.length]),
    [
      ["Hari ini", 5000000, 15000.5, 2],
      ["Kemarin", 0, 20000, 1],
    ],
  );
  assert.equal(groupByDay(list, "2026-12-20")[1].label, "Selasa, 8 Des");
  assert.deepEqual(monthBalance([{ amount: 0.3 }], 0.1), {
    income: 0.3,
    spent: 0.1,
    net: 0.2,
  });
});
