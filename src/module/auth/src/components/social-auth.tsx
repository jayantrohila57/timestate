import { Button } from "@timestate/packages-ui/components/button";
import { Separator } from "@timestate/packages-ui/components/separator";
import { ToastPrimitive } from "@timestate/packages-ui/components/toast";

export type SocialAuthLabels = {
  google: string;
  github: string;
  googleUnavailable: string;
  githubUnavailable: string;
  emailSeparator: string;
};

/** Real sign-in handlers are supplied by the authenticated host. Unconfigured providers inform users without redirecting. */
export function SocialAuthButtons({
  labels,
  disabled = false,
  providers = { google: false, github: false },
  onProvider,
}: {
  labels: SocialAuthLabels;
  disabled?: boolean;
  providers?: { google: boolean; github: boolean };
  onProvider?: (provider: "google" | "github") => void | Promise<void>;
}) {
  const toast = ToastPrimitive.useToastManager();
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Separator className="min-w-0 flex-1" aria-hidden="true" />
        <span className="shrink-0">{labels.emailSeparator}</span>
        <Separator className="min-w-0 flex-1" aria-hidden="true" />
      </div>
      <div className="grid gap-2">
        <Button
          className="w-full"
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            providers.google && onProvider
              ? void onProvider("google")
              : toast.add({ type: "info", title: labels.googleUnavailable, timeout: 5000 })
          }
        >
          <img
            alt=""
            aria-hidden="true"
            className="size-4 shrink-0 object-contain"
            width={16}
            height={16}
            src={new URL("../../assets/google-g.png", import.meta.url).href}
          />
          {labels.google}
        </Button>
        <Button
          className="w-full"
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            providers.github && onProvider
              ? void onProvider("github")
              : toast.add({ type: "info", title: labels.githubUnavailable, timeout: 5000 })
          }
        >
          <img
            alt=""
            aria-hidden="true"
            className="size-4 shrink-0 object-contain dark:hidden"
            width={16}
            height={16}
            src={new URL("../../assets/github-black.svg", import.meta.url).href}
          />
          <img
            alt=""
            aria-hidden="true"
            className="hidden size-4 shrink-0 object-contain dark:block"
            width={16}
            height={16}
            src={new URL("../../assets/github-white.svg", import.meta.url).href}
          />
          {labels.github}
        </Button>
      </div>
    </div>
  );
}
