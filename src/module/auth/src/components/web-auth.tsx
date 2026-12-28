import { type ReactNode, useState } from "react";

export type AuthCredentials = { email: string; password: string };
export type SignUpInput = AuthCredentials & { name: string };
export type SessionUser = { readonly id: string; readonly roles: readonly string[] };

type WebAuthProps = {
  title: string;
  emailLabel: string;
  passwordLabel: string;
  submitLabel: string;
  footerLabel: string;
  renderFooterLink: (className: string) => ReactNode;
  pending: boolean;
  feedback: string | null;
} & (
  | { mode: "sign-in"; onSubmit: (input: AuthCredentials) => void }
  | { mode: "sign-up"; nameLabel: string; onSubmit: (input: SignUpInput) => void }
);

export function WebAuthForm(props: WebAuthProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (props.pending) return;
          const credentials = { email: email.trim(), password };
          if (props.mode === "sign-up") props.onSubmit({ ...credentials, name: name.trim() });
          else props.onSubmit(credentials);
        }}
      >
        {props.mode === "sign-up" ? (
          <label className="block space-y-1 text-sm">
            <span>{props.nameLabel}</span>
            <input
              className="w-full rounded border border-neutral-300 px-3 py-2"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>
        ) : null}
        <label className="block space-y-1 text-sm">
          <span>{props.emailLabel}</span>
          <input
            className="w-full rounded border border-neutral-300 px-3 py-2"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{props.passwordLabel}</span>
          <input
            className="w-full rounded border border-neutral-300 px-3 py-2"
            type="password"
            autoComplete={props.mode === "sign-up" ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {props.feedback !== null ? (
          <p className="text-sm text-red-700" role="alert">
            {props.feedback}
          </p>
        ) : null}
        <button
          type="submit"
          className="rounded bg-neutral-900 px-3 py-2 text-sm text-white disabled:opacity-50"
          disabled={props.pending}
        >
          {props.submitLabel}
        </button>
      </form>
      <p className="text-sm text-neutral-600">
        {props.footerLabel} {props.renderFooterLink("underline")}
      </p>
    </div>
  );
}

export type WebAccountPanelProps = {
  title: string;
  signedInAs: string;
  roles: readonly string[];
  signOutLabel: string;
  pending: boolean;
  onSignOut: () => void;
  renderHomeLink: (className: string) => ReactNode;
};

export function WebAccountPanel(props: WebAccountPanelProps) {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      <p className="text-neutral-700">{props.signedInAs}</p>
      <p className="text-sm text-neutral-500">roles: {props.roles.join(", ")}</p>
      <button
        type="button"
        className="rounded bg-neutral-900 px-3 py-2 text-sm text-white"
        onClick={props.onSignOut}
        disabled={props.pending}
      >
        {props.signOutLabel}
      </button>
      <p className="text-sm">{props.renderHomeLink("underline")}</p>
    </div>
  );
}
