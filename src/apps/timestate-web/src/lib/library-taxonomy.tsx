import type { QueryScope } from "@timestate/feature-query-kit";

import { useState } from "react";
import { useTranslations } from "use-intl";

import {
  checkboxPlugin,
  FieldKit,
  menuSelectPlugin,
  textPlugin,
} from "@timestate/feature-field-kit";
import {
  type Category,
  categories,
  categorySchema,
  useCategoryGet,
  useCategorySet,
} from "@timestate/module-category/client";
import {
  useFileTagsGet,
  useFileTagsSet,
  useTagCreate,
  useTagDelete,
  useTagList,
  useTagUpdate,
} from "@timestate/module-tag/client";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@timestate/packages-ui/components/dialog";

const SelectField = menuSelectPlugin.Component;
const CheckboxField = checkboxPlugin.Component;
const TextField = textPlugin.Component;

type Tag = { id: string; name: string };
const emptyInput = { query: {}, params: {}, body: {} };
const fileInput = (id: string) => ({ query: {}, params: { id }, body: {} });
export const tagAssignmentLimit = 50;
export const normalizeTagName = (name: string) => name.normalize("NFKC").trim().toLowerCase();
export function canSaveTagName(name: string, existing: readonly Tag[], editingId?: string) {
  const normalized = normalizeTagName(name);
  return Boolean(
    normalized &&
      name.trim().length <= 80 &&
      !existing.some((tag) => tag.id !== editingId && normalizeTagName(tag.name) === normalized),
  );
}
export function sameTagAssignment(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id) => right.includes(id));
}
function feedbackScope(scope: QueryScope, t: ReturnType<typeof useTranslations>) {
  return {
    ...scope,
    mutationFeedback: { pending: t("saving"), success: t("saved"), failure: () => t("saveFailed") },
  };
}
function CategoryEditor({
  scope,
  fileId,
  initial,
  canWrite,
  busy,
}: {
  scope: QueryScope;
  fileId: string;
  initial: Category | null;
  canWrite: boolean;
  busy: boolean;
}) {
  const t = useTranslations("Web.explorer.taxonomy"),
    label = useTranslations("AuthSections.storageCategoryLabels");
  const [value, setValue] = useState<Category | null>(initial);
  const mutation = useCategorySet(feedbackScope(scope, t));
  return (
    <div className="space-y-2">
      <FieldKit className="gap-2">
        <SelectField
          label={t("category")}
          value={value}
          placeholder={label("uncategorized")}
          options={categories.map((key) => ({ value: key, label: label(key) }))}
          disabled={!canWrite || busy || mutation.isPending}
          onValueChange={(v) => {
            const parsed = categorySchema.safeParse(v);
            setValue(parsed.success ? parsed.data : null);
          }}
        />
      </FieldKit>
      <p className="text-xs text-muted-foreground">{t("categoryDescription")}</p>
      {canWrite && (
        <>
          <p className="text-xs text-muted-foreground">{t("clearCategoryNote")}</p>
          <Button
            variant="outline"
            size="sm"
            className="h-10 sm:h-8"
            disabled={busy || mutation.isPending || value === initial}
            onClick={() => mutation.mutate({ ...fileInput(fileId), body: { category: value } })}
          >
            {t("saveCategory")}
          </Button>
        </>
      )}
    </div>
  );
}
export function TagAssignmentEditor({
  scope,
  fileId,
  assigned,
  tags,
  canWrite,
  busy,
}: {
  scope: QueryScope;
  fileId: string;
  assigned: readonly Tag[];
  tags: readonly Tag[];
  canWrite: boolean;
  busy: boolean;
}) {
  const t = useTranslations("Web.explorer.taxonomy");
  const initial = assigned.map((x) => x.id),
    [selected, setSelected] = useState(initial);
  const mutation = useFileTagsSet(feedbackScope(scope, t));
  const known = new Set(tags.map((x) => x.id));
  const stale = selected.some((id) => !known.has(id));
  const disabled = !canWrite || busy || mutation.isPending || stale;
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">{t("tags")}</legend>
      <p className="text-xs text-muted-foreground">{t("tagDescription")}</p>
      {tags.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noTags")}</p>
      ) : (
        <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
          {tags.map((tag) => (
            <CheckboxField
              key={tag.id}
              label={tag.name}
              className="min-w-0 gap-2 rounded px-1 py-1 text-sm"
              value={selected.includes(tag.id)}
              disabled={
                disabled || (!selected.includes(tag.id) && selected.length >= tagAssignmentLimit)
              }
              onValueChange={(checked) => {
                setSelected((prev) =>
                  checked
                    ? prev.includes(tag.id) || prev.length >= tagAssignmentLimit
                      ? prev
                      : [...prev, tag.id]
                    : prev.filter((id) => id !== tag.id),
                );
              }}
            />
          ))}
        </div>
      )}
      {stale && (
        <p role="alert" className="text-xs text-destructive">
          {t("staleTags")}
        </p>
      )}
      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {t("tagCount", { count: selected.length, total: tagAssignmentLimit })}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-10 sm:h-8"
            disabled={disabled || sameTagAssignment(initial, selected)}
            onClick={() => mutation.mutate({ ...fileInput(fileId), body: { tagIds: selected } })}
          >
            {t("saveTags")}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
/** Render only inside the already owner-validated, active file details dialog. */
export function LibraryFileTaxonomy({
  scope,
  fileId,
  canWrite,
}: {
  scope: QueryScope;
  fileId: string;
  canWrite: boolean;
}) {
  const t = useTranslations("Web.explorer.taxonomy");
  const category = useCategoryGet(scope, fileInput(fileId), { staleTime: 0 });
  const assigned = useFileTagsGet(scope, fileInput(fileId), { staleTime: 0 });
  const tags = useTagList(scope, emptyInput, { staleTime: 0 });
  const [showManager, setShowManager] = useState(false);
  const categoryReady = category.isSuccess && category.data.fileId === fileId;
  const tagsReady = assigned.isSuccess && assigned.data.fileId === fileId && tags.isSuccess;
  return (
    <section aria-label={t("title")} className="space-y-4">
      <h3 className="text-sm font-semibold">{t("title")}</h3>
      {categoryReady ? (
        <CategoryEditor
          key={category.data.category ?? "none"}
          scope={scope}
          fileId={fileId}
          initial={category.data.category}
          canWrite={canWrite}
          busy={category.isFetching}
        />
      ) : (
        <p role="status" className="text-xs text-muted-foreground">
          {category.isError ? t("loadFailed") : t("loading")}
          {category.isError && (
            <Button variant="ghost" size="sm" onClick={() => void category.refetch()}>
              {t("retry")}
            </Button>
          )}
        </p>
      )}
      {tagsReady ? (
        <TagAssignmentEditor
          key={assigned.data.tags
            .map((x) => x.id)
            .sort()
            .join(",")}
          scope={scope}
          fileId={fileId}
          assigned={assigned.data.tags}
          tags={tags.data.items}
          canWrite={canWrite}
          busy={assigned.isFetching || tags.isFetching}
        />
      ) : (
        <p role="status" className="text-xs text-muted-foreground">
          {assigned.isError || tags.isError ? t("loadFailed") : t("loading")}
          {(assigned.isError || tags.isError) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void assigned.refetch();
                void tags.refetch();
              }}
            >
              {t("retry")}
            </Button>
          )}
        </p>
      )}
      {canWrite && (
        <>
          <Button
            variant="outline"
            size="sm"
            className="h-10 sm:h-8"
            onClick={() => setShowManager(true)}
          >
            {t("manageTags")}
          </Button>
          {showManager && (
            <LibraryTagManager scope={scope} open={showManager} onOpenChange={setShowManager} />
          )}
        </>
      )}
    </section>
  );
}
export function LibraryTagManager({
  scope,
  open,
  onOpenChange,
}: {
  scope: QueryScope;
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const t = useTranslations("Web.explorer.taxonomy");
  const list = useTagList(scope, emptyInput, { staleTime: 0 });
  const create = useTagCreate(feedbackScope(scope, t)),
    update = useTagUpdate(feedbackScope(scope, t)),
    remove = useTagDelete(feedbackScope(scope, t));
  const [name, setName] = useState(""),
    [editing, setEditing] = useState<Tag | null>(null),
    [confirm, setConfirm] = useState<Tag | null>(null);
  const tags = list.data?.items ?? [];
  const pending = create.isPending || update.isPending || remove.isPending;
  const disabled = pending || list.isFetching || !list.isSuccess;
  const valid = canSaveTagName(name, tags, editing?.id);
  const cancel = () => {
    setEditing(null);
    setName("");
    setConfirm(null);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!pending) onOpenChange(v);
      }}
    >
      <DialogPopup className="max-w-lg" showCloseButton={false} bottomStickOnMobile={false}>
        <DialogHeader>
          <DialogTitle>{t("manageTags")}</DialogTitle>
          <DialogDescription>{t("manageDescription")}</DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3">
          <FieldKit className="gap-2">
            <TextField
              label={editing ? t("renameTag") : t("newTag")}
              value={name}
              onValueChange={setName}
              maxLength={80}
              disabled={disabled}
            />
          </FieldKit>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="h-10 sm:h-8"
              disabled={disabled || !valid}
              onClick={() => {
                const onSuccess = () => cancel();
                if (editing)
                  update.mutate(
                    { ...fileInput(editing.id), body: { name: name.trim() } },
                    { onSuccess },
                  );
                else create.mutate({ ...emptyInput, body: { name: name.trim() } }, { onSuccess });
              }}
            >
              {editing ? t("renameTag") : t("createTag")}
            </Button>
            {editing && (
              <Button variant="outline" size="sm" onClick={cancel} disabled={pending}>
                {t("cancel")}
              </Button>
            )}
          </div>
          {name.trim() && !valid && (
            <p role="alert" className="text-xs text-destructive">
              {t("invalidTag")}
            </p>
          )}
          {list.isError ? (
            <div role="alert" className="text-sm">
              {t("loadFailed")}{" "}
              <Button variant="outline" size="sm" onClick={() => void list.refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : list.isPending ? (
            <p role="status" className="text-xs">
              {t("loading")}
            </p>
          ) : tags.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noTags")}</p>
          ) : (
            <ul className="max-h-64 divide-y overflow-auto rounded-md border">
              {tags.map((tag) => (
                <li key={tag.id} className="flex flex-wrap items-center gap-2 p-2">
                  <span className="min-w-0 flex-1 break-all text-sm">{tag.name}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => {
                      setEditing(tag);
                      setName(tag.name);
                      setConfirm(null);
                    }}
                  >
                    {t("renameTag")}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive-outline"
                    disabled={disabled}
                    onClick={() => setConfirm(tag)}
                  >
                    {t("deleteTag")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {confirm && (
            <div role="alert" className="space-y-2 rounded border border-destructive/30 p-3">
              <p className="text-sm break-words">{t("deleteConfirm", { name: confirm.name })}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => setConfirm(null)}
                >
                  {t("cancel")}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={disabled}
                  onClick={() =>
                    remove.mutate(fileInput(confirm.id), {
                      onSuccess: () => {
                        if (editing?.id === confirm.id) cancel();
                        else setConfirm(null);
                      },
                    })
                  }
                >
                  {t("deleteTag")}
                </Button>
              </div>
            </div>
          )}
        </DialogPanel>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            {t("close")}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
