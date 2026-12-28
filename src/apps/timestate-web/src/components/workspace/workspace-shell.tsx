import type { SessionUser } from "@/lib/auth-api";

import { Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

export function WorkspaceShell({
  locale,
  session,
  signingOut,
  onSignOut,
  children,
}: {
  locale: string;
  session: SessionUser;
  signingOut: boolean;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      return localStorage.getItem("timestate.workspace.theme") === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    try {
      localStorage.setItem("timestate.workspace.theme", next);
    } catch {
      /* Private browser storage may be unavailable. */
    }
  }
  return (
    <div className="workspace-shell" data-theme={theme} data-collapsed={collapsed}>
      <aside className="workspace-sidebar" aria-label="Workspace navigation">
        <div className="workspace-brand">Timestate</div>
        <nav aria-label="Main navigation">
          <Link
            to="/$locale/workspace"
            params={{ locale }}
            search={{}}
            className="workspace-nav-link"
          >
            Files
          </Link>
        </nav>
      </aside>
      <div className="workspace-inset">
        <header className="workspace-header">
          <div className="workspace-header-left">
            <button
              type="button"
              className="workspace-button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label="Toggle sidebar"
              aria-expanded={!collapsed}
            >
              ☰
            </button>
            <span className="workspace-header-label">Workspace</span>
          </div>
          <div className="workspace-header-controls">
            <button
              type="button"
              className="workspace-button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "light" ? "Dark" : "Light"}
            </button>
            <Link
              className="workspace-profile"
              to="/$locale/account"
              params={{ locale }}
              title={session.id}
            >
              <span className="workspace-avatar" aria-hidden="true">
                {session.roles[0]?.at(0)?.toUpperCase() ?? "U"}
              </span>
              <span>Account</span>
            </Link>
            <button
              type="button"
              className="workspace-button"
              disabled={signingOut}
              onClick={onSignOut}
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </header>
        <div className="workspace-content">{children}</div>
      </div>
    </div>
  );
}
