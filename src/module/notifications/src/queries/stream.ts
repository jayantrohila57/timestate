import type { QueryScope } from "@timestate/feature-query-kit";
import type { z } from "zod";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { streamNotificationRecord } from "../schema/notifications.schema.js";

export type NotificationStreamStatus = "idle" | "connecting" | "connected" | "disconnected";
export type StreamNotification = z.output<typeof streamNotificationRecord>;

/** Native credentialed SSE subscription; the API resumes with Last-Event-ID automatically. */
export function subscribeNotificationStream(
  scope: Pick<QueryScope, "actorId" | "config">,
  onNotification: (notification: StreamNotification) => void,
  onStatus: (state: NotificationStreamStatus) => void,
) {
  if (!scope.actorId || typeof EventSource === "undefined") {
    onStatus("idle");
    return () => {};
  }

  const origin = scope.config?.apiOrigin ?? "";
  onStatus("connecting");
  const source = new EventSource(`${origin.replace(/\/$/, "")}/api/rest/notifications/stream`, {
    withCredentials: true,
  });
  source.onopen = () => onStatus("connected");
  source.onerror = () => onStatus("disconnected");
  source.addEventListener("notification", (event) => {
    try {
      const result = streamNotificationRecord.safeParse(JSON.parse(event.data));
      if (result.success) onNotification(result.data);
    } catch {
      /* Ignore malformed events, never guess state. */
    }
  });

  return () => source.close();
}

export const callNotificationStream = subscribeNotificationStream;

export function useNotificationStream(scope: QueryScope, enabled = true) {
  const queryClient = useQueryClient(),
    actorId = scope.actorId,
    origin = scope.config?.apiOrigin ?? "";
  const [state, setState] = useState<NotificationStreamStatus>("idle");
  useEffect(() => {
    if (!(enabled && actorId)) {
      setState("idle");
      return;
    }

    return subscribeNotificationStream(
      { actorId, config: { apiOrigin: origin } },
      (event) => {
        if (event.inboxVisible === false) return;
        for (const domain of ["notifications", "stats"])
          void queryClient.invalidateQueries({ queryKey: ["timestate", origin, actorId, domain] });
      },
      setState,
    );
  }, [enabled, actorId, origin, queryClient]);
  return state;
}
