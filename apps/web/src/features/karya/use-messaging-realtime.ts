"use client";

import { useEffect, useRef } from "react";
import {
  MESSAGING_SOCKET_EVENTS, type MessagingJoinAck, type MessagingMessageChangedEvent, type MessagingMessageNewEvent,
} from "@pulih/contracts";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function useMessagingRealtime(conversationId: string | null, callbacks: {
  onConnected: () => void;
  onMessage: (event: MessagingMessageNewEvent) => void;
  onChanged: (messageId: string) => void;
  onRead: (event: { conversationId: string; userId?: string }) => void;
}) {
  const handlers = useRef(callbacks);
  useEffect(() => { handlers.current = callbacks; }, [callbacks]);

  useEffect(() => {
    const endpoint = process.env.NEXT_PUBLIC_SOCKET_URL?.trim()
      || process.env.NEXT_PUBLIC_API_URL?.trim();
    const supabase = getSupabaseBrowserClient();
    if (!conversationId || !endpoint || !supabase) return;

    let stopped = false;
    let cleanup: (() => void) | undefined;
    void import("socket.io-client").then(({ io }) => {
      if (stopped) return;
      const origin = new URL(endpoint, window.location.origin).origin;
      const socket = io(origin, {
        path: "/socket.io",
        autoConnect: false,
        auth: (done) => {
          void supabase.auth.getSession().then(({ data }) => {
            done({ token: data.session?.access_token });
          }).catch(() => done({}));
        },
      });
      socket.on("connect", () => {
        socket.timeout(5_000).emit(MESSAGING_SOCKET_EVENTS.join, { conversationId }, (error: Error | null, ack?: MessagingJoinAck) => {
          if (!error && ack?.ok && !stopped) handlers.current.onConnected();
        });
      });
      socket.on("disconnect", (reason) => {
        if (reason === "io server disconnect" && !stopped) socket.connect();
      });
      socket.on(MESSAGING_SOCKET_EVENTS.messageNew, (event: MessagingMessageNewEvent) => {
        if (event.conversationId === conversationId) handlers.current.onMessage(event);
      });
      socket.on(MESSAGING_SOCKET_EVENTS.messageRead, (event: { conversationId: string; userId?: string }) => {
        if (event.conversationId === conversationId) handlers.current.onRead(event);
      });
      socket.on(MESSAGING_SOCKET_EVENTS.messageChanged, (event: MessagingMessageChangedEvent) => {
        if (event.conversationId === conversationId) handlers.current.onChanged(event.messageId);
      });
      socket.connect();
      cleanup = () => {
        socket.removeAllListeners();
        socket.disconnect();
      };
    }).catch(() => undefined);
    return () => {
      stopped = true;
      cleanup?.();
    };
  }, [conversationId]);
}
