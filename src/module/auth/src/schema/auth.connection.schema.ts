import { z } from "zod";

import { rpcProcedureInput, timestateResponseSchema } from "@timestate/packages-errors";

export const connectionProvider = z.enum(["google", "github"]);
export type ConnectionProvider = z.infer<typeof connectionProvider>;
export const startSocialLinkInput = rpcProcedureInput({
  body: z.strictObject({
    locale: z.enum(["en-IN", "en-US", "hi-IN", "ur-IN"]),
    provider: connectionProvider,
    returnTo: z.string().max(2048).optional(),
  }),
});
export const unlinkSocialAccountInput = rpcProcedureInput({
  params: z.strictObject({ provider: connectionProvider }),
  body: z.strictObject({}),
});
export const socialLinkOutput = timestateResponseSchema(z.strictObject({ url: z.url() }));
