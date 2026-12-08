// src/hooks/use-heartbeat.ts
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/src/providers/auth-provider";

const SEED_ONLINE_USERS = 86;

export function useHeartbeat() {
  const { user, supabase } = useAuth();
  const [onlineCount, setOnlineCount] = useState<number>(SEED_ONLINE_USERS);

  useEffect(() => {
    if (!supabase) return;

    // กัน channel ซ้ำใน dev / strict mode
    const existingChannel = supabase.getChannels().find(
      (c) => c.topic === "realtime:global_online_users"
    );

    if (existingChannel) {
      supabase.removeChannel(existingChannel);
    }

    const channel = supabase.channel("global_online_users", {
      config: {
        presence: {
          key:
            user?.id ||
            `guest-${Math.random().toString(36).substring(2, 10)}`,
        },
      },
    });

    // register callback ก่อน subscribe เสมอ
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();

      // จำนวนคนจริงจาก realtime
      const realUsers = Object.keys(state).length;

      // seed + realtime users
      setOnlineCount(SEED_ONLINE_USERS + realUsers);
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({
          is_logged_in: !!user?.id,
          online_at: new Date().toISOString(),
        });
      }
    });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [supabase, user?.id]);

  return { onlineCount };
}