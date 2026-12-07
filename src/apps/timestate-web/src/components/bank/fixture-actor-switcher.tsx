import { useState } from "react";
import { useTranslations } from "use-intl";
import type { FixtureActorPreset } from "@/lib/fixture-actor";
import { loadFixtureActorPreset, saveFixtureActorPreset } from "@/lib/fixture-actor";

export function FixtureActorSwitcher({ onChange }: { onChange?: () => void }) {
  const t = useTranslations("Bank");
  const [preset, setPreset] = useState<FixtureActorPreset>(() => loadFixtureActorPreset());

  const options: FixtureActorPreset[] = ["admin", "viewer", "anonymous"];

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm">
      <span className="font-medium text-neutral-700">{t("fixtureRoleLabel")}</span>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={
            option === preset
              ? "rounded bg-neutral-900 px-2 py-1 text-white"
              : "rounded bg-white px-2 py-1 text-neutral-800 ring-1 ring-neutral-200 hover:bg-neutral-100"
          }
          onClick={() => {
            saveFixtureActorPreset(option);
            setPreset(option);
            onChange?.();
          }}
        >
          {t(`fixtureRole.${option}`)}
        </button>
      ))}
    </div>
  );
}
