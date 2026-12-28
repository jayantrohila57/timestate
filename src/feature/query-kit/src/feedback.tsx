import { createContext, type ReactNode, useContext, useState } from "react";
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
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setNotices((list) => list.filter((item) => item.id !== n.id))}
              >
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
