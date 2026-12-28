import type { AuthCredentials, SessionUser } from "./web-auth.js";

import { type ReactNode, useState } from "react";

export function ConsoleSignInForm(props: {
  pending: boolean;
  feedback: string | null;
  onSubmit: (input: AuthCredentials) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <section className="mx-auto max-w-md space-y-6 pt-12">
      <h1 className="text-2xl font-semibold text-white">Sign in</h1>
      <p className="text-sm text-neutral-400">
        Admin operators only. Use an account with the admin role.
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!props.pending) props.onSubmit({ email: email.trim(), password });
        }}
      >
        <label className="block space-y-1 text-sm">
          <span className="text-neutral-300">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-neutral-300">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white"
          />
        </label>
        {props.feedback !== null ? (
          <p className="text-sm text-amber-400" role="alert">
            {props.feedback}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={props.pending}
          className="w-full rounded-md bg-sky-600 px-4 py-2 font-medium text-white hover:bg-sky-500 disabled:opacity-50"
        >
          {props.pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </section>
  );
}

export function ConsoleAccountPanel(props: {
  session: SessionUser | null;
  pending: boolean;
  onSignOut: () => void;
}) {
  if (props.session === null) return <p className="text-neutral-400">Loading session…</p>;
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Operator home for user management, audit, and health — coming next.
          </p>
        </div>
        <button
          type="button"
          onClick={props.onSignOut}
          disabled={props.pending}
          className="rounded-md border border-neutral-600 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-800 disabled:opacity-50"
        >
          Sign out
        </button>
      </div>
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-4 text-sm">
        <p className="text-neutral-300">Signed in as</p>
        <p className="font-mono text-white">{props.session.id}</p>
        <p className="mt-2 text-neutral-500">roles: {props.session.roles.join(", ")}</p>
      </div>
    </section>
  );
}

export function ConsoleForbiddenPanel(props: {
  pending: boolean;
  onSignOut: () => void;
  renderSignInLink: (className: string) => ReactNode;
}) {
  return (
    <section className="mx-auto max-w-lg space-y-4 pt-12 text-center">
      <h1 className="text-2xl font-semibold text-white">Access denied</h1>
      <p className="text-neutral-400">
        This console requires the <span className="font-mono text-neutral-300">admin</span> role on
        your account.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={props.onSignOut}
          disabled={props.pending}
          className="rounded-md bg-neutral-800 px-4 py-2 text-sm text-white hover:bg-neutral-700"
        >
          Sign out
        </button>
        {props.renderSignInLink("rounded-md border border-neutral-600 px-4 py-2 text-sm")}
      </div>
    </section>
  );
}
