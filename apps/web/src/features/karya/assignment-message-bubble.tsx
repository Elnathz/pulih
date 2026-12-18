"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, CheckCheck, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fetchMessagePhoto } from "./messaging-api";

const TIME = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

type DeliveryStatus = "sending" | "sent" | "read" | "failed";

const delivery = {
  sending: { Icon: Clock3, label: "Sedang dikirim" },
  sent: { Icon: Check, label: "Terkirim" },
  read: { Icon: CheckCheck, label: "Dibaca" },
} as const;

export function MessageBubble({
  text,
  date,
  outgoing,
  status,
  edited,
  removed,
  children,
  actions,
  onRetry,
}: {
  text: string;
  date: string;
  outgoing: boolean;
  status?: DeliveryStatus;
  edited?: boolean;
  removed?: boolean;
  children?: ReactNode;
  actions?: ReactNode;
  onRetry?: () => void;
}) {
  const indicator = status && status !== "failed" ? delivery[status] : null;

  return (
    <li
      className={cn(
        "group flex min-w-0 max-w-full items-end gap-1",
        outgoing ? "self-end flex-row-reverse" : "self-start",
      )}
    >
      <div
        className={cn(
          "max-w-[min(80vw,28rem)] min-w-0 rounded-2xl px-3.5 py-2 text-sm shadow-2xs sm:max-w-[min(70%,28rem)]",
          outgoing
            ? "rounded-br-xs border border-primary/15 bg-accent text-foreground"
            : "rounded-bl-xs border border-border/90 bg-card text-foreground",
          removed && "border-border/70 bg-card/85",
        )}
      >
        {children}
        {removed ? (
          <p className="italic text-muted-foreground">Pesan ditarik</p>
        ) : text ? (
          <p className="whitespace-pre-wrap wrap-anywhere leading-relaxed">{text}</p>
        ) : null}
        <div className="mt-1 flex flex-wrap items-center justify-end gap-1 text-[11px] leading-none text-muted-foreground">
          {edited && !removed && <span>Diedit</span>}
          <time dateTime={date} className="tabular-nums">
            {TIME.format(new Date(date))}
          </time>
          {indicator && !removed && (
            <span
              role="img"
              aria-label={indicator.label}
              title={indicator.label}
              className="inline-flex items-center"
            >
              <indicator.Icon
                aria-hidden="true"
                className={cn(
                  "size-3.5",
                  status === "read" ? "text-primary" : "text-muted-foreground",
                )}
              />
            </span>
          )}
        </div>
        {status === "failed" && (
          <Button
            type="button"
            variant="link"
            className="mt-1 min-h-11 px-0 text-xs text-destructive"
            onClick={onRetry}
          >
            Gagal dikirim. Coba lagi
          </Button>
        )}
      </div>
      {actions}
    </li>
  );
}

export function LocalPhoto({ file, className }: { file: File; className?: string }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const node = image.current;
    if (!node || typeof URL.createObjectURL !== "function") return;
    const url = URL.createObjectURL(file);
    node.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- this temporary URL exists only in the browser
    <img
      ref={image}
      alt="Pratinjau foto"
      className={cn("mb-1.5 max-h-52 w-full rounded-xl bg-muted/40 object-contain", className)}
    />
  );
}

export function ConversationPhoto({
  userId,
  conversationId,
  messageId,
}: {
  userId: string | null;
  conversationId: string;
  messageId: string;
}) {
  const photo = useQuery({
    queryKey: ["user", userId, "conversations", conversationId, "photo", messageId],
    queryFn: () => fetchMessagePhoto(conversationId, messageId),
    enabled: Boolean(userId),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  if (!photo.data) {
    return photo.isError ? (
      <Button
        type="button"
        variant="link"
        className="min-h-11 px-0 text-xs"
        onClick={() => void photo.refetch()}
      >
        Muat ulang foto
      </Button>
    ) : (
      <p className="p-2 text-xs text-muted-foreground">Memuat foto...</p>
    );
  }
  return (
    <a
      href={photo.data.url}
      target="_blank"
      rel="noreferrer"
      aria-label="Buka foto dalam ukuran penuh"
      className="mb-1.5 block overflow-hidden rounded-xl bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the source is a scoped, short-lived Storage URL */}
      <img
        src={photo.data.url}
        alt="Foto dalam percakapan"
        loading="lazy"
        referrerPolicy="no-referrer"
        className="max-h-60 w-full object-contain"
      />
    </a>
  );
}
