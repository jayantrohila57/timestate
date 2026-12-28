import type { ReactNode } from "react";

import { Button } from "@timestate/packages-ui/components/button";

export function ConsoleForbiddenPanel(props: {
  pending: boolean;
  onSignOut: () => void;
  renderSignInLink: (props: { className: string }) => ReactNode;
}) {
  return (
    <section className="mx-auto max-w-lg space-y-4 pt-12 text-center">
      <h1 className="text-2xl font-semibold text-white">Access denied</h1>
      <p className="text-neutral-400">
        This console requires the <span className="font-mono text-neutral-300">admin</span> role on
        your account.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Button
          type="button"
          onClick={props.onSignOut}
          disabled={props.pending}
          variant="secondary"
          size="sm"
        >
          Sign out
        </Button>
        {props.renderSignInLink({
          className: "rounded-md border border-neutral-600 px-4 py-2 text-sm",
        })}
      </div>
    </section>
  );
}
