// src/providers/heartbeat-provider.tsx
"use client";

import { useHeartbeat } from "@/src/hooks/useHeartbeat";

export function HeartbeatProvider() {
  useHeartbeat();
  return null; // ไม่ render UI
}