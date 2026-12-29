import { cleanup, render, screen } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildIntlConfigForPreferences, buildUseIntlProviderProps } from "@timestate/feature-intl";
import { urlLocales } from "@timestate/packages-config/url-registry";

import { useUploadQueueLabels } from "./upload-queue-labels";

afterEach(cleanup);
function Probe() {
  const copy = useUploadQueueLabels();
  const ordinary = Object.values(copy).filter((value) => typeof value === "string");
  return (
    <output data-testid="copy">
      {JSON.stringify([
        ordinary,
        copy.journalStatus,
        copy.itemStatus,
        copy.stage,
        copy.journalStep?.("registration", "upload"),
        copy.journalStep?.("object_read_checksum", "verifying"),
        copy.journalStep?.("inspect_document", "metadata"),
        copy.journalStep?.("extract_text", "extracting"),
        copy.journalStep?.("embed_chunks", "indexing"),
        copy.journalStep?.("save_index", "indexing"),
        copy.journalStep?.("classify_document", "indexing"),
        copy.journalStep?.("organize_file", "indexing"),
        copy.reason?.("CLASSIFICATION_REVIEW"),
        copy.reason?.("FOLDER_ASSIGNED"),
        copy.categoryLabel?.("insurance"),
        copy.journalStep?.(null, "indexing"),
        copy.attempt?.(2),
        copy.cardStep?.(3),
        copy.formatTime?.("2026-01-01T00:00:00.000Z"),
        copy.formatDuration?.(100),
        copy.formatDuration?.(200),
        copy.formatDuration?.(10),
        copy.deferSummaryNotice?.(1, 0),
        copy.deferSummaryNotice?.(2, 1),
        copy.deferSummaryNotice?.(0, 3),
        copy.attentionCount?.(2),
        copy.encryptedCount?.(1),
      ])}
    </output>
  );
}
describe("localized upload conversation", () => {
  it.each(urlLocales)("resolves every conversation and journal label in %s", (locale) => {
    const props = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale }));
    const onError = vi.fn();
    render(
      <IntlProvider
        locale={props.locale}
        messages={props.messages}
        timeZone={props.timeZone}
        formats={props.formats}
        onError={onError}
      >
        <Probe />
      </IntlProvider>,
    );
    expect(onError).not.toHaveBeenCalled();
    const copy = screen.getByTestId("copy").textContent;
    expect(copy).not.toMatch(/Web\.uploadQueue\.|Web\.importHistory\./u);
    expect(copy).not.toContain("undefined");
  });
});
