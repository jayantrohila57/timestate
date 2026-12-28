import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

import { consoleLoginUrl } from "@/lib/console-auth-redirect";

const signInSearchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/sign-in/")({
  validateSearch: signInSearchSchema,
  beforeLoad: ({ search }) => {
    throw redirect({ href: consoleLoginUrl(search.redirect), reloadDocument: true, replace: true });
  },
});
