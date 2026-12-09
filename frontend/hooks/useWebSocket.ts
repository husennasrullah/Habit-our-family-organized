"use client";

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { reconnectDelay, websocketUrl } from "@/lib/realtime";
import type { ApiResponse, WsMessage } from "@/types";

const WS_URL = websocketUrl(
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1",
  process.env.NEXT_PUBLIC_WS_URL,
);

interface UseWebSocketOptions {
  onMessage: (msg: WsMessage) => void;
  enabled?: boolean;
}

/**
 * Terhubung ke hub WebSocket backend. Browser tidak bisa mengirim header
 * Authorization pada WebSocket, jadi setiap koneksi meminta tiket sekali pakai
 * lewat API (yang sudah memakai token + refresh otomatis), lalu membuka
 * /ws?ticket=…. Putus koneksi → reconnect dengan jeda bertahap.
 */
export function useWebSocket({ onMessage, enabled = true }: UseWebSocketOptions) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let ws: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let stopped = false;

    const retry = () => {
      if (stopped) return;
      timer = setTimeout(connect, reconnectDelay(attempt++));
    };

    async function connect() {
      if (stopped) return;
      let ticket: string;
      try {
        const { data } = await api.post<ApiResponse<{ ticket: string }>>(
          "/ws/ticket",
        );
        ticket = data.data.ticket;
      } catch {
        retry();
        return;
      }
      if (stopped) return;
      const socket = new WebSocket(
        `${WS_URL}?ticket=${encodeURIComponent(ticket)}`,
      );
      ws = socket;
      socket.onopen = () => {
        attempt = 0;
      };
      socket.onmessage = (e) => {
        try {
          onMessageRef.current(JSON.parse(e.data as string) as WsMessage);
        } catch {
          // abaikan pesan yang rusak
        }
      };
      socket.onclose = () => {
        if (ws === socket) ws = null;
        retry();
      };
      socket.onerror = () => socket.close();
    }

    void connect();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      ws?.close();
    };
  }, [enabled]);
}
