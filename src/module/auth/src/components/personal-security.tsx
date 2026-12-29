import type { ReactNode } from "react";
import type {
  ConnectedAccountRecord,
  DeviceAuthorizationRecord,
  McpOverviewRecord,
} from "../schema/auth.security.schema.js";

import {
  AppWindow,
  CircleCheck,
  Clock3,
  KeyRound,
  Link2,
  Mail,
  Monitor,
  Plug,
  ShieldCheck,
  ShieldOff,
  Unlink,
} from "lucide-react";

import { ActionButton } from "@timestate/feature-action-kit";
import {
  deviceDateTimeFormatter,
  deviceNumberFormatter,
  getMessages,
} from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

export type SignInAvailability = { google: boolean; github: boolean; magicLink: boolean };
type SocialProvider = ConnectedAccountRecord["provider"];

function ProviderIcon({ provider }: { provider: SocialProvider | "magicLink" }) {
  if (provider === "magicLink") return <Mail aria-hidden className="size-4" />;
  if (provider === "google")
    return (
      <img
        alt=""
        aria-hidden
        className="size-4 object-contain"
        src={new URL("../../assets/google-g.png", import.meta.url).href}
      />
    );
  return (
    <>
      <img
        alt=""
        aria-hidden
        className="size-4 object-contain dark:hidden"
        src={new URL("../../assets/github-black.svg", import.meta.url).href}
      />
      <img
        alt=""
        aria-hidden
        className="hidden size-4 object-contain dark:block"
        src={new URL("../../assets/github-white.svg", import.meta.url).href}
      />
    </>
  );
}

function Summary({
  icon,
  title,
  detail,
  count,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  count: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-md border bg-muted/15 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <span className="shrink-0 text-lg font-semibold tabular-nums">{count}</span>
    </div>
  );
}

function SecurityRow({
  icon,
  title,
  description,
  status,
  tone,
  metadata,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  status: string;
  tone: "success" | "secondary" | "warning";
  metadata?: ReactNode;
}) {
  return (
    <li className="min-w-0 rounded-md border bg-background p-2.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-md border bg-muted/50 text-muted-foreground">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium">{title}</p>
          <p className="mt-0.5 break-words text-xs text-muted-foreground">{description}</p>
        </div>
        <Badge variant={tone} className="whitespace-normal text-center">
          {tone === "success" && <CircleCheck aria-hidden className="size-3" />}
          {status}
        </Badge>
      </div>
      {metadata && (
        <div className="ms-10 mt-2 grid min-w-0 gap-1 text-xs text-muted-foreground">
          {metadata}
        </div>
      )}
    </li>
  );
}

function Panel({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ul
      aria-label={label}
      className="grid min-w-0 list-none gap-1.5 rounded-md border bg-muted/15 p-1.5"
    >
      {children}
    </ul>
  );
}

export function PersonalSignInMethods({
  availability,
  locale,
}: {
  availability: SignInAvailability;
  locale: string;
}) {
  const { AuthSections: section, AuthSecurity: labels } = getMessages(locale);
  const methods = [
    { id: "magicLink", name: section.passwordlessEmail, detail: labels.magicLinkDetail },
    { id: "google", name: "Google", detail: labels.googleDetail },
    { id: "github", name: "GitHub", detail: labels.githubDetail },
  ] as const;
  const format = deviceNumberFormatter(locale);
  const enabled = methods.filter(({ id }) => availability[id]).length;
  return (
    <div className="grid min-w-0 gap-2.5" data-security-methods>
      <Summary
        icon={<ShieldCheck aria-hidden className="size-5" />}
        title={labels.availableMethods}
        detail={section.passwordlessDescription}
        count={`${format.format(enabled)} / ${format.format(methods.length)}`}
      />
      <Panel label={section.password}>
        {methods.map(({ id, name, detail }) => (
          <SecurityRow
            key={id}
            icon={<ProviderIcon provider={id} />}
            title={name}
            description={detail}
            status={availability[id] ? labels.available : labels.unavailable}
            tone={availability[id] ? "success" : "secondary"}
          />
        ))}
      </Panel>
      <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <KeyRound aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        <p>{labels.passwordDisabled}</p>
      </div>
    </div>
  );
}

export function PersonalConnectedAccounts({
  accounts,
  locale,
  availability,
  onLink,
  onUnlink,
  pending = false,
}: {
  accounts: readonly ConnectedAccountRecord[];
  locale: string;
  availability?: SignInAvailability;
  onLink?: (provider: SocialProvider) => Promise<void>;
  onUnlink?: (provider: SocialProvider) => Promise<void>;
  pending?: boolean;
}) {
  const { AuthSections: section, AuthSecurity: labels } = getMessages(locale);
  const providers = [
    { id: "google", name: "Google", detail: labels.googleDetail },
    { id: "github", name: "GitHub", detail: labels.githubDetail },
  ] as const;
  const date = deviceDateTimeFormatter(locale, { dateStyle: "medium" });
  const count = deviceNumberFormatter(locale).format(accounts.length);
  return (
    <div className="grid min-w-0 gap-2.5" data-security-connections>
      <Summary
        icon={<Link2 aria-hidden className="size-5" />}
        title={labels.linkedProviders}
        detail={labels.connectionsDetail}
        count={count}
      />
      <Panel label={section.connectedAccounts}>
        {providers.map(({ id, name, detail }) => {
          const account = accounts.find(({ provider }) => provider === id);
          return (
            <SecurityRow
              key={id}
              icon={<ProviderIcon provider={id} />}
              title={name}
              description={detail}
              status={account ? labels.connected : labels.notConnected}
              tone={account ? "success" : "secondary"}
              metadata={
                <>
                  {account && (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <Clock3 aria-hidden className="size-3" />
                      {labels.connectedOn}: {date.format(new Date(account.connectedAt))}
                    </span>
                  )}
                  <div className="flex flex-wrap items-center gap-2 justify-end">
                    {account && onUnlink && (
                      <ActionButton
                        action={{
                          label: labels.disconnect,
                          icon: <Unlink aria-hidden />,
                          disabled: pending || accounts.length < 2,
                          destructive: true,
                          confirmation: {
                            title: labels.disconnectTitle,
                            description: labels.disconnectDetail,
                            confirmLabel: labels.disconnect,
                          },
                          onAction: () => onUnlink(id),
                        }}
                      />
                    )}
                    {!account && onLink && (
                      <ActionButton
                        appearance="outline"
                        action={{
                          label: labels.connect,
                          icon: <Link2 aria-hidden />,
                          disabled: pending || !availability?.[id],
                          onAction: () => onLink(id),
                        }}
                      />
                    )}
                  </div>
                </>
              }
            />
          );
        })}
      </Panel>
      <p className="text-xs text-muted-foreground">
        {onLink && onUnlink ? labels.connectionManagementNote : labels.connectionControlsNote}
      </p>
    </div>
  );
}

export function PersonalMcpApplications({
  grants,
  locale,
  onRevoke,
  pending = false,
}: {
  grants: readonly DeviceAuthorizationRecord[];
  locale: string;
  onRevoke?: (id: string) => Promise<void>;
  pending?: boolean;
}) {
  const { AuthSections: section, AuthSecurity: labels } = getMessages(locale);
  const date = deviceDateTimeFormatter(locale, { dateStyle: "medium" });
  const scopeNames = {
    "mcp:read": labels.scopeRead,
    "mcp:write": labels.scopeWrite,
    "mcp:admin": labels.scopeAdmin,
  };
  const count = deviceNumberFormatter(locale).format(grants.length);
  return (
    <div className="grid min-w-0 gap-2.5" data-security-mcp-apps>
      <Summary
        icon={<AppWindow aria-hidden className="size-5" />}
        title={labels.authorizedApplications}
        detail={labels.deviceDetail}
        count={count}
      />
      {grants.length ? (
        <Panel label={section.mcpApplications}>
          {grants.map((grant) => (
            <SecurityRow
              key={grant.id}
              icon={
                grant.status === "approved" ? (
                  <AppWindow aria-hidden className="size-4" />
                ) : (
                  <ShieldOff aria-hidden className="size-4" />
                )
              }
              title={grant.name}
              description={labels.mcpApplication}
              status={grant.status === "approved" ? labels.approved : labels.disabled}
              tone={grant.status === "approved" ? "success" : "warning"}
              metadata={
                <>
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <Clock3 aria-hidden className="size-3" />
                    {labels.authorizedOn}: {date.format(new Date(grant.createdAt))}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {grant.scopes.map((scope) => (
                      <Badge key={scope} variant="outline">
                        {scopeNames[scope]}
                      </Badge>
                    ))}
                  </div>
                  {onRevoke && (
                    <div className="mt-1 flex justify-end">
                      <ActionButton
                        action={{
                          label: labels.revokeAuthorization,
                          icon: <Unlink aria-hidden />,
                          destructive: true,
                          disabled: pending,
                          confirmation: {
                            title: labels.revokeAuthorizationTitle,
                            description: labels.revokeAuthorizationDescription,
                            confirmLabel: labels.revokeAuthorization,
                          },
                          onAction: () => onRevoke(grant.id),
                        }}
                      />
                    </div>
                  )}
                </>
              }
            />
          ))}
        </Panel>
      ) : (
        <div className="grid justify-items-center gap-1 rounded-md border bg-muted/15 px-3 py-5 text-center">
          <AppWindow aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm font-medium">{labels.noAuthorizations}</p>
          <p className="max-w-xs text-xs text-muted-foreground">{labels.noAuthorizationsDetail}</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">{labels.authorizationsNote}</p>
    </div>
  );
}

export function PersonalMcpOverview({
  overview,
  locale,
}: {
  overview: McpOverviewRecord;
  locale: string;
}) {
  const { AuthSecurity: labels } = getMessages(locale);
  const scopes = {
    "mcp:read": { title: labels.scopeRead, detail: labels.scopeReadDetail },
    "mcp:write": { title: labels.scopeWrite, detail: labels.scopeWriteDetail },
    "mcp:admin": { title: labels.scopeAdmin, detail: labels.scopeAdminDetail },
  };
  return (
    <div className="grid min-w-0 gap-2.5" data-security-mcp-overview>
      <Summary
        icon={<Plug aria-hidden className="size-5" />}
        title={overview.available ? labels.mcpLocalOnly : labels.mcpUnavailable}
        detail={labels.mcpOverviewDetail}
        count={
          <Badge variant={overview.available ? "success" : "secondary"}>
            {overview.available ? labels.available : labels.unavailable}
          </Badge>
        }
      />
      <section className="grid gap-2 rounded-md border bg-muted/15 p-3">
        <h3 className="text-sm font-medium">{labels.mcpEndpoint}</h3>
        {overview.endpoint ? (
          <div className="rounded-md border bg-background p-2.5 text-xs">
            <code className="break-all select-all">{overview.endpoint}</code>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{labels.mcpEndpointUnavailable}</p>
        )}
      </section>
      <section className="grid min-w-0 gap-1.5">
        <h3 className="text-sm font-medium">{labels.mcpScopes}</h3>
        <p className="text-xs text-muted-foreground">{labels.mcpScopesDetail}</p>
        <Panel label={labels.mcpScopes}>
          {overview.scopes.map((scope) => (
            <SecurityRow
              key={scope}
              icon={<ShieldCheck aria-hidden className="size-4" />}
              title={scopes[scope].title}
              description={scopes[scope].detail}
              status={scope}
              tone="secondary"
            />
          ))}
        </Panel>
      </section>
    </div>
  );
}

export function PersonalDeviceAccess({
  sessionCount,
  otherSessionCount,
  locale,
  onSessions,
  onRevokeOthers,
  pending = false,
  onMcp,
}: {
  sessionCount: number;
  otherSessionCount: number;
  locale: string;
  onRevokeOthers: () => Promise<void>;
  pending?: boolean;
  onSessions: () => void;
  onMcp: () => void;
}) {
  const { AuthSecurity: labels, AuthSections: section } = getMessages(locale);
  return (
    <div className="grid gap-2.5" data-security-device-access>
      <Summary
        icon={<Monitor aria-hidden className="size-5" />}
        title={labels.browserSessions}
        detail={section.sessionsDescription}
        count={deviceNumberFormatter(locale).format(sessionCount)}
      />
      <div className="grid gap-1.5 rounded-md border bg-muted/15 p-1.5">
        <div className="grid gap-2 rounded-md border bg-background p-3">
          <div className="flex items-start gap-2">
            <Monitor aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{labels.deviceUnavailable}</p>
              <p className="text-xs text-muted-foreground">{labels.deviceUnavailableDetail}</p>
            </div>
            <Badge variant="secondary">{labels.unavailable}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="w-fit" onClick={onSessions}>
              {labels.openSessions}
            </Button>
            {otherSessionCount > 0 && (
              <ActionButton
                action={{
                  label: section.revokeOthers,
                  destructive: true,
                  disabled: pending,
                  confirmation: {
                    title: section.revokeOthers,
                    description: section.revokeOthersDescription,
                    confirmLabel: section.revokeOthers,
                  },
                  onAction: onRevokeOthers,
                }}
              />
            )}
          </div>
        </div>
        <div className="grid gap-2 rounded-md border bg-background p-3">
          <div className="flex items-start gap-2">
            <Plug aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <p className="min-w-0 flex-1 text-xs text-muted-foreground">
              {labels.mcpSeparateDetail}
            </p>
          </div>
          <Button variant="outline" size="sm" className="w-fit" onClick={onMcp}>
            {labels.openMcp}
          </Button>
        </div>
      </div>
    </div>
  );
}
