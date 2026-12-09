const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const Module = require("node:module");
const original = Module._extensions[".ts"];
Module._extensions[".ts"] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    file,
  );
// lib/tasks.ts mengimpor "@/types" hanya sebagai tipe (hilang saat transpile).
const {
  filterTasks,
  groupTasks,
  weekProgress,
  taskOverview,
  canCompleteTask,
  canManageTasks,
  parseRepeat,
  buildRepeat,
  describeRepeat,
} = require(path.join(__dirname, "../lib/tasks.ts"));
Module._extensions[".ts"] = original;
process.env.TZ = "Asia/Jakarta";

// Jumat 13 Nov 2026, 00:30 WIB (masih Kamis di UTC).
const now = new Date("2026-11-13T00:30:00+07:00");
const base = { description: "", points: 0, is_recurring: false, recurrence_rule: "" };
const tasks = [
  { ...base, id: "today", title: "Cuci piring", description: "Setelah makan", status: "pending", assigned_to: "a", due_date: "2026-11-13T00:00:00Z" },
  { ...base, id: "late", title: "Belanja", status: "in_progress", assigned_to: "b", due_date: "2026-11-12" },
  { ...base, id: "done-week", title: "Merapikan mainan", status: "done", assigned_to: "a", due_date: "2026-11-12", completed_at: "2026-11-09T01:00:00Z" },
  { ...base, id: "done-old", title: "Lama", status: "done", assigned_to: "a", completed_at: "2026-11-08T10:00:00Z" },
  { ...base, id: "waiting", title: "Lipat baju", status: "done", assigned_to: "a", needs_approval: true, completed_at: "2026-11-01T10:00:00Z" },
  { ...base, id: "none", title: "Siram tanaman", status: "pending", assigned_to: null, due_date: null },
  { ...base, id: "sunday", title: "Jalan pagi", status: "pending", assigned_to: "b", due_date: "2026-11-15" },
  { ...base, id: "next-week", title: "Baca buku", status: "pending", assigned_to: "b", due_date: "2026-11-16" },
];
const ids = (list) => list.map((t) => t.id);

test("tasks are grouped by due date in Jakarta time; done shows this week + waiting", () => {
  const g = groupTasks(tasks, now);
  assert.deepEqual(ids(g.overdue), ["late"]);
  assert.deepEqual(ids(g.today), ["today"]);
  assert.deepEqual(ids(g.week), ["sunday"]);
  assert.deepEqual(ids(g.later), ["next-week"]);
  assert.deepEqual(ids(g.unscheduled), ["none"]);
  // Menunggu dicek selalu tampil dan di atas; selesai minggu lalu tidak.
  assert.deepEqual(ids(g.done), ["waiting", "done-week"]);
});

test("week progress counts completions this week against work due by Sunday", () => {
  // selesai pekan ini: done-week (9 Nov); waiting selesai 1 Nov → tidak.
  // terbuka s.d. Minggu: late, today, sunday.
  assert.deepEqual(weekProgress(tasks, now), { done: 1, total: 4 });
  assert.deepEqual(taskOverview(tasks, now), { overdue: 1, today: 1, review: 1 });
});

test("scope and search filters", () => {
  const f = (scope, search = "") => ids(filterTasks(tasks, { scope, search, memberId: "a" }));
  assert.deepEqual(f("mine"), ["today", "done-week", "done-old", "waiting"]);
  assert.deepEqual(f("unassigned"), ["none"]);
  assert.deepEqual(f("all", " MAKAN "), ["today"]);
});

test("only adults manage; children complete only their own or unassigned tasks", () => {
  assert.equal(canManageTasks("admin"), true);
  assert.equal(canManageTasks("member"), true);
  assert.equal(canManageTasks("child"), false);
  assert.equal(canCompleteTask({ assigned_to: "b" }, "member", "a"), true);
  assert.equal(canCompleteTask({ assigned_to: "a" }, "child", "a"), true);
  assert.equal(canCompleteTask({ assigned_to: null }, "child", "a"), true);
  assert.equal(canCompleteTask({ assigned_to: "b" }, "child", "a"), false);
  assert.equal(canCompleteTask({ assigned_to: "a" }, "view_only", "a"), false);
});

test("repeat rules round-trip and read naturally", () => {
  const wed = "2026-12-09";
  assert.deepEqual(parseRepeat("", wed), { kind: "none", weekdays: [3], monthDay: 9 });
  assert.equal(buildRepeat(parseRepeat("weekly:5,1,1", wed)), "weekly:1,5");
  assert.equal(buildRepeat({ kind: "weekly", weekdays: [], monthDay: 1 }), "");
  assert.equal(buildRepeat(parseRepeat("monthly:31", wed)), "monthly:31");
  assert.equal(buildRepeat(parseRepeat("daily", wed)), "daily");
  assert.equal(buildRepeat(parseRepeat("none", wed)), "");
  assert.equal(describeRepeat("daily"), "Setiap hari");
  assert.equal(describeRepeat("weekly:1,2,3,4,5"), "Setiap hari kerja");
  assert.equal(describeRepeat("weekly:6,7"), "Setiap akhir pekan");
  assert.equal(describeRepeat("weekly:1,4"), "Setiap Senin, Kamis");
  assert.equal(describeRepeat("weekly:1,3,5"), "Setiap Sen, Rab, Jum");
  assert.equal(describeRepeat("monthly:15"), "Setiap tanggal 15");
  assert.equal(describeRepeat(""), "");
});
