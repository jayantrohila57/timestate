import { z } from "zod";

import { rpcProcedureInput, timestateResponseSchema } from "@timestate/packages-errors";

const credentials = z
  .object({
    email: z
      .email()
      .meta({ description: "The account email address.", examples: ["user@example.com"] }),
    password: z
      .string()
      .min(1)
      .meta({
        format: "password",
        writeOnly: true,
        description: "The account password. Use your own credentials when testing.",
        examples: ["Example-only-123!"],
      }),
  })
  .strict();
export const signUpInput = rpcProcedureInput({
  body: credentials.extend({
    password: z
      .string()
      .min(8)
      .max(128)
      .meta({
        format: "password",
        writeOnly: true,
        description: "Choose a new password of 8–128 characters.",
        examples: ["Example-only-123!"],
      }),
    name: z
      .string()
      .trim()
      .min(1)
      .meta({ description: "The display name for the new account.", examples: ["Example User"] }),
  }),
});
export const signInInput = rpcProcedureInput({ body: credentials });
export const emptyInput = rpcProcedureInput({ body: z.strictObject({}) });
export const mutationOutput = timestateResponseSchema(z.null());
export const sessionOutput = timestateResponseSchema(
  z.object({ id: z.string(), roles: z.array(z.string()) }).nullable(),
);

const loginDestination = z.object({
  locale: z.enum(["en-IN", "en-US", "hi-IN", "ur-IN"]),
  returnTo: z.string().max(2048).optional(),
});
export const magicLinkInput = rpcProcedureInput({
  body: loginDestination
    .extend({ email: z.email(), name: z.string().trim().min(1).max(100).optional() })
    .strict(),
});
export const socialSignInInput = rpcProcedureInput({
  body: loginDestination.extend({ provider: z.enum(["google", "github"]) }).strict(),
});
export const socialSignInOutput = timestateResponseSchema(z.object({ url: z.url() }));
export const authProvidersOutput = timestateResponseSchema(
  z.object({ google: z.boolean(), github: z.boolean(), magicLink: z.boolean() }),
);
