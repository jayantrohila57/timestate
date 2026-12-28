import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
export type MutationStatus = "pending" | "success" | "failed" | "error";
type Notice = { id: number; message: string; status: MutationStatus };
type Feedback = {
  begin: (label: string) => number;
  finish: (id: number, status: Exclude<MutationStatus, "pending">, message: string) => void;
};
const Context = createContext<Feedback>({ begin: () => 0, finish: () => undefined });
let nextId = 0;
export function MutationFeedbackProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const dismiss = (id: number) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setNotices((current) => current.filter((item) => item.id !== id));
  };
  useEffect(
    () => () => {
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
    },
    [],
  );
  const feedback: Feedback = {
    begin(label) {
      const id = ++nextId;
      setNotices((current) => [
        ...current,
        { id, message: `${label}: Working…`, status: "pending" },
      ]);
      return id;
    },
    finish(id, status, message) {
      setNotices((current) =>
        current.map((item) => (item.id === id ? { id, status, message } : item)),
      );
      const previous = timers.current.get(id);
      if (previous) clearTimeout(previous);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), 5000),
      );
    },
  };
  return (
    <Context.Provider value={feedback}>
      {children}
      <aside
        aria-label="Mutation feedback"
        aria-live="polite"
        style={{ position: "fixed", right: 16, bottom: 16, zIndex: 1000 }}
      >
        {notices.map((n) => (
          <div
            key={n.id}
            role={n.status === "error" ? "alert" : "status"}
            style={{
              background: "Canvas",
              color:
                n.status === "success"
                  ? "green"
                  : n.status === "failed"
                    ? "#9a6700"
                    : n.status === "error"
                      ? "#b91c1c"
                      : "CanvasText",
              border: "1px solid currentColor",
              padding: 8,
              marginTop: 4,
            }}
          >
            {n.message}
            {n.status !== "pending" && (
              <button type="button" aria-label="Dismiss" onClick={() => dismiss(n.id)}>
                ×
              </button>
            )}
          </div>
        ))}
      </aside>
    </Context.Provider>
  );
}
export const useMutationFeedback = () => useContext(Context);
