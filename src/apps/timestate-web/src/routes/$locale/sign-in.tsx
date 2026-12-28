import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect as routeRedirect,
  useNavigate,
} from "@tanstack/react-router";
import type { SupportedLocale } from "@timestate/feature-intl";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { z } from "zod";
import { signIn } from "@/lib/auth-api";
import { authSessionQueryKey, authSessionQueryOptions } from "@/lib/auth-query";
import { envelopeFeedbackMessage } from "@/lib/envelope-feedback";
import type { RouterContext } from "@/router-context";

const signInSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/$locale/sign-in")({
  validateSearch: signInSearchSchema,
  beforeLoad: async ({ context, params }) => {
    const session = await (context as RouterContext).queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (session)
      throw routeRedirect({
        to: "/$locale/workspace",
        params: { locale: params.locale },
        search: {},
      });
  },
  component: SignInPage,
});

function SignInPage() {
  const t = useTranslations("Auth");
  const { locale } = Route.useParams();
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const supportedLocale = locale as SupportedLocale;

  const mutation = useMutation({
    mutationFn: () =>
      signIn(supportedLocale, {
        email: email.trim(),
        password,
      }),
    onSuccess: async (envelope) => {
      if (envelope.status !== "success") {
        setFeedback(envelopeFeedbackMessage({ locale: supportedLocale }, envelope));
        return;
      }
      await queryClient.invalidateQueries({ queryKey: authSessionQueryKey(supportedLocale) });
      if (
        redirect?.startsWith(`/${locale}/`) &&
        !redirect.startsWith("//") &&
        !redirect.includes("\\")
      ) {
        window.location.assign(redirect);
        return;
      }
      await navigate({ to: "/$locale/workspace", params: { locale }, search: {} });
    },
  });

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">{t("signIn")}</h1>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setFeedback(null);
          mutation.mutate();
        }}
      >
        <label className="block space-y-1 text-sm">
          <span>{t("email")}</span>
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
          <span>{t("password")}</span>
          <input
            className="w-full rounded border border-neutral-300 px-3 py-2"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {feedback !== null ? (
          <p className="text-sm text-red-700" role="alert">
            {feedback}
          </p>
        ) : null}
        <button
          type="submit"
          className="rounded bg-neutral-900 px-3 py-2 text-sm text-white disabled:opacity-50"
          disabled={mutation.isPending}
        >
          {t("submitSignIn")}
        </button>
      </form>
      <p className="text-sm text-neutral-600">
        {t("noAccount")}{" "}
        <Link to="/$locale/sign-up" params={{ locale }} className="underline">
          {t("signUp")}
        </Link>
      </p>
    </div>
  );
}
