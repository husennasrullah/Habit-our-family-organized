/**
 * URL WebSocket: pakai NEXT_PUBLIC_WS_URL bila diset, selain itu diturunkan
 * dari URL API (https://host/api/v1 → wss://host/ws), sesuai proxy nginx.
 */
export function websocketUrl(apiUrl: string, explicit?: string) {
  if (explicit) return explicit;
  const url = new URL(apiUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = url.pathname.replace(/\/api\/v\d+\/?$/, "") + "/ws";
  url.search = "";
  url.hash = "";
  return url.toString();
}

/**
 * Query yang perlu diambil ulang saat backend mengabarkan resource berubah.
 * Kalender menggabungkan tugas, liburan, jadwal makan, dan vaksin anak,
 * jadi perubahan pada resource itu juga menyegarkan "events".
 */
const SYNC_KEYS: Record<string, string[]> = {
  events: ["events"],
  tasks: ["tasks", "events"],
  expenses: ["expenses"],
  incomes: ["incomes"],
  budgets: ["budgets"],
  "shopping-items": ["shopping-items", "expenses"],
  "financial-goals": ["financial-goals"],
  bills: ["bills", "expenses", "events"],
  "meal-plans": ["meal-plans", "events"],
  trips: ["trips", "events"],
  memories: ["memories"],
  kids: ["kids", "events"],
  documents: ["documents"],
  ibadah: ["ibadah"],
  family: ["family", "family-members"],
};

export function syncQueryKeys(resource: unknown): string[] {
  return typeof resource === "string" ? (SYNC_KEYS[resource] ?? []) : [];
}

/** Jeda reconnect: 1s, 2s, 4s … maksimal 30s. */
export function reconnectDelay(attempt: number) {
  return Math.min(30_000, 1_000 * 2 ** Math.max(0, attempt));
}
