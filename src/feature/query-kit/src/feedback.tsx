import { createContext, type ReactNode, useContext, useMemo, useState } from "react";

import { ToastPrimitive, ToastProvider } from "@timestate/packages-ui/components/toast";

export type MutationStatus = "pending" | "success" | "failed" | "error";
type Feedback = {
  begin: (label: string, message?: string) => number;
  finish: (id: number, status: Exclude<MutationStatus, "pending">, message: string) => void;
};
const Context = createContext<Feedback>({ begin: () => 0, finish: () => undefined });
let nextId = 0;
const statusType = {
  pending: "loading",
  success: "success",
  failed: "warning",
  error: "error",
} as const;

export function MutationFeedbackProvider({ children }: { children: ReactNode }) {
  const [manager] = useState(() =>
    ToastPrimitive.createToastManager<{ mutationStatus: MutationStatus }>(),
  );
  const feedback = useMemo<Feedback>(
    () => ({
      begin(label, message) {
        const id = ++nextId;
        manager.add({
          id: String(id),
          title: message ?? `${label}: Working…`,
          type: statusType.pending,
          timeout: 0,
          data: { mutationStatus: "pending" },
        });
        return id;
      },
      finish(id, status, message) {
        manager.update(String(id), {
          title: message,
          type: statusType[status],
          timeout: 5000,
          priority: status === "error" ? "high" : "low",
          data: { mutationStatus: status },
        });
      },
    }),
    [manager],
  );
  return (
    <ToastProvider toastManager={manager}>
      <Context.Provider value={feedback}>{children}</Context.Provider>
    </ToastProvider>
  );
}
export const useMutationFeedback = () => useContext(Context);
