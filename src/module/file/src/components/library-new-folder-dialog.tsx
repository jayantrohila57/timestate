"use client";

import type { ComponentProps } from "react";

import { useRef, useState } from "react";
import { z } from "zod";

import { TextField } from "@timestate/feature-field-kit/text";
import { FormKit, useFormKitPending } from "@timestate/feature-form-kit";
import { name as folderNameSchema } from "@timestate/module-private-files/schemas";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Popover,
  PopoverDescription,
  PopoverPopup,
  PopoverTitle,
} from "@timestate/packages-ui/components/popover";

export type LibraryNewFolderLabels = {
  newFolder: string;
  newFolderDescription: string;
  folderName: string;
  create: string;
  cancel: string;
  requiredName: string;
  invalidName?: string;
  createFailed?: string;
};

export type LibraryNewFolderDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labels: LibraryNewFolderLabels;
  locale: string;
  onCreateFolder: (name: string) => Promise<void>;
  initialName?: string | undefined;
  anchor?: ComponentProps<typeof PopoverPopup>["anchor"];
};

function FolderActions({ labels, close }: { labels: LibraryNewFolderLabels; close: () => void }) {
  const pending = useFormKitPending();
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button type="button" variant="outline" size="sm" disabled={pending} onClick={close}>
        {labels.cancel}
      </Button>
      <FormKit.Submit size="sm">{labels.create}</FormKit.Submit>
    </div>
  );
}

export function LibraryNewFolderDialog({
  open,
  onOpenChange,
  labels,
  locale,
  onCreateFolder,
  initialName = "",
  anchor,
}: LibraryNewFolderDialogProps) {
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const dir = locale === "ur-IN" ? "rtl" : "ltr";
  const schema = z.object({
    name: z
      .string()
      .trim()
      .min(1, labels.requiredName)
      .refine(
        (value) => !value || folderNameSchema.safeParse(value).success,
        labels.invalidName ?? labels.requiredName,
      ),
  });
  const close = () => {
    if (!pendingRef.current) onOpenChange(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next, eventDetails) => {
        if (pendingRef.current) {
          eventDetails.cancel();
          return;
        }
        onOpenChange(next);
      }}
    >
      <PopoverPopup
        anchor={anchor}
        align="end"
        className="w-72 max-w-full [&_[data-slot=popover-viewport]]:py-3"
        dir={dir}
      >
        {open && (
          <>
            <div className="mb-3 flex flex-col gap-1">
              <PopoverTitle className="text-sm">{labels.newFolder}</PopoverTitle>
              <PopoverDescription className="text-xs">
                {labels.newFolderDescription}
              </PopoverDescription>
            </div>
            <FormKit
              schema={schema}
              defaultValues={{ name: initialName }}
              isPending={pending}
              dir={dir}
              lang={locale}
              {...(labels.createFailed ? { fallbackError: labels.createFailed } : {})}
              onSubmit={async ({ name }) => {
                if (pendingRef.current) return;
                pendingRef.current = true;
                setPending(true);
                try {
                  await onCreateFolder(name);
                  onOpenChange(false);
                } finally {
                  pendingRef.current = false;
                  setPending(false);
                }
              }}
            >
              {({ control }) => (
                <>
                  <div className="min-w-0">
                    <FormKit.Field
                      name="name"
                      control={control}
                      render={({ field, fieldState }) => (
                        <TextField
                          {...FormKit.bindField({ field, fieldState }, pending)}
                          id="library-new-folder-name"
                          label={labels.folderName}
                          required
                          locale={locale}
                          dir={dir}
                          maxLength={200}
                          autoComplete="off"
                        />
                      )}
                    />
                  </div>
                  <FolderActions labels={labels} close={close} />
                </>
              )}
            </FormKit>
          </>
        )}
      </PopoverPopup>
    </Popover>
  );
}
