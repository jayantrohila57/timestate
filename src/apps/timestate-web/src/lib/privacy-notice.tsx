import { useState } from "react";

import { Button } from "@timestate/packages-ui/components/button";

import { monitoringConsent, setMonitoringConsent } from "./public-monitoring";

const sections = [
  {
    title: "Fictional-data alpha",
    content:
      "The hosted alpha is restricted to approved testing accounts. Use only fictional test documents, not actual bank statements, account numbers or other personal financial records. Real financial processing will be reviewed separately before release.",
  },
  {
    title: "What we collect",
    content:
      "Timestate stores the account name, email address, profile image if supplied, sign-in provider identity, browser session information (including IP address and user agent), account preferences, and security activity. You decide which financial files you upload. File contents, metadata, extracted text, classifications, embeddings and processing history can contain personal financial information.",
  },
  {
    title: "How your data is used",
    content:
      "We use account information to authenticate you and operate your private workspace. Uploaded documents are processed to identify, organize, summarize and index them for retrieval. We collect AI usage measurements and operational activity to maintain and protect the service. Google sign-in requests basic identity information only; Timestate does not access Gmail, Drive or other Google account content through sign-in.",
  },
  {
    title: "Service providers",
    content:
      "The hosted service uses Vercel for the application, private Blob storage and background processing, Neon for its database, and Resend to deliver sign-in links and receive privacy requests. Google and GitHub are optional sign-in providers. Document excerpts, and images where extraction requires them, may be sent to the configured Vercel AI Gateway model for classification, summarization or embedding. Direct free-tier Gemini is blocked for private document processing in production. Production AI requests require zero-retention and no-training routing, and fail if eligible routing is unavailable. Original fictional QA files verified by their exact byte hashes may use standard model retention while synthetic testing is enabled; modified or unknown files cannot use that exception. Providers may process information in accordance with their applicable service terms.",
  },
  {
    title: "Access and security",
    content:
      "The application restricts financial records to the workspace owner and authorizes private downloads. Browser sessions and connected applications can be reviewed and revoked. HTTPS protects hosted connections. No security measure is absolute. Keep access to your sign-in email and connected accounts secure.",
  },
  {
    title: "Retention during the alpha",
    content:
      "Sign-in links expire after ten minutes and are single-use. Revocation ends authorization; it does not automatically erase historical records. Uploaded files, extracted records, account information, audit events and backups may remain until manually removed. Automatic permanent deletion and a final production retention schedule are not yet available. Fictional test records may be cleared during testing.",
  },
  {
    title: "Your data and account",
    content:
      "Settings lets you review sessions, connections, activity and export account details. That export does not include financial documents. You may submit or cancel an account-deletion request in Settings. A request does not currently perform automatic permanent erasure of the account, files, database records or backups. Until deletion is completed, data may remain stored. Do not upload documents you do not have permission to process.",
  },
] as const;

export function PrivacyNotice() {
  const [monitoring, setMonitoring] = useState(monitoringConsent);
  const [saveFailed, setSaveFailed] = useState(false);
  function updateMonitoring(enabled: boolean) {
    const saved = setMonitoringConsent(enabled);
    setSaveFailed(!saved);
    if (saved || !enabled) setMonitoring(enabled);
  }
  return (
    <article className="grid min-w-0 gap-4 text-start text-sm">
      <p className="text-xs text-muted-foreground">Last updated: 29 December 2026</p>
      <p>
        Timestate is a personal financial document workspace. This notice explains its current data
        practices.
      </p>
      {sections.map(({ title, content }) => (
        <section key={title} className="grid gap-1">
          <h2 className="font-semibold">{title}</h2>
          <p className="leading-relaxed text-muted-foreground">{content}</p>
        </section>
      ))}
      <section className="grid gap-2">
        <h2 className="font-semibold">Optional public website measurement</h2>
        <p className="leading-relaxed text-muted-foreground">
          With your permission, Vercel Web Analytics and Speed Insights measure visits and
          performance on public landing and privacy pages only. Sign-in, private workspace pages,
          queries, document contents and financial records are excluded. Your choice is saved in
          this browser; allowing measurement applies on the next full page load.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={monitoring ? "default" : "outline"}
            aria-pressed={monitoring}
            onClick={() => updateMonitoring(true)}
          >
            Allow measurement
          </Button>
          <Button
            type="button"
            size="sm"
            variant={!monitoring ? "default" : "outline"}
            aria-pressed={!monitoring}
            onClick={() => updateMonitoring(false)}
          >
            Do not allow
          </Button>
        </div>
        {saveFailed && (
          <p role="alert" className="text-xs text-destructive">
            Your browser could not save your choice.
          </p>
        )}
      </section>
      <section className="grid gap-1">
        <h2 className="font-semibold">Privacy contact</h2>
        <p className="leading-relaxed text-muted-foreground">
          For questions, corrections or deletion requests, email{" "}
          <a className="break-all underline" href="mailto:8fbb99ae@oldajoroiz.resend.app">
            8fbb99ae@oldajoroiz.resend.app
          </a>
          . This address delivers to the Timestate Privacy inbox in Resend. Please do not attach
          financial documents or include passwords, account numbers or other sensitive identifiers.
        </p>
      </section>
    </article>
  );
}
