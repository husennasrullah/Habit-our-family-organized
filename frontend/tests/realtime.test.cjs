const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
function load(rel) {
  const file = path.resolve(__dirname, rel);
  const mod = new Module(file, module);
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    file,
  );
  return mod.exports;
}
const { websocketUrl, syncQueryKeys, reconnectDelay } = load("../lib/realtime.ts");

test("websocket URL follows the API host behind the nginx /ws proxy", () => {
  assert.equal(
    websocketUrl("https://habit.senlabs.web.id/api/v1"),
    "wss://habit.senlabs.web.id/ws",
  );
  assert.equal(
    websocketUrl("http://localhost:8080/api/v1/"),
    "ws://localhost:8080/ws",
  );
  assert.equal(
    websocketUrl("http://x/api/v1", "ws://override:9/ws"),
    "ws://override:9/ws",
  );
});

test("sync messages refresh the module and the combined calendar", () => {
  assert.deepEqual(syncQueryKeys("tasks"), ["tasks", "events"]);
  assert.deepEqual(syncQueryKeys("expenses"), ["expenses"]);
  assert.deepEqual(syncQueryKeys("unknown"), []);
  assert.deepEqual(syncQueryKeys(undefined), []);
});

test("reconnect backs off and caps at 30 seconds", () => {
  assert.deepEqual([0, 1, 2, 5, 10].map(reconnectDelay), [1000, 2000, 4000, 30000, 30000]);
});
