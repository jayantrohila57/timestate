import { createFileRoute } from "@tanstack/react-router";

import { PrivacyNotice } from "@/lib/privacy-notice";

export const Route = createFileRoute("/$locale/_public/privacy")({
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="grid w-full min-w-0 gap-3">
      <h1 className="text-lg font-semibold">Privacy notice</h1>
      <PrivacyNotice />
    </div>
  );
}
