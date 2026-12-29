/** A server-only restriction for the fictional-data alpha. Never expose the allowed address. */
export function alphaAccountAllowed(
  allowedEmail: string | undefined,
  email: string,
  verified: boolean,
) {
  return (
    allowedEmail === undefined || (verified && email.toLowerCase() === allowedEmail.toLowerCase())
  );
}
