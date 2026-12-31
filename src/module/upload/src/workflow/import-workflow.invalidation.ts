/** One bounded flush for a burst of upload/workflow hints, without losing inbox-visible events. */
export function createImportInvalidation(onChanged: (inboxChanged: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inboxChanged = false;
  return {
    schedule(visible: boolean) {
      inboxChanged ||= visible;
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        const notifyInbox = inboxChanged;
        inboxChanged = false;
        onChanged(notifyInbox);
      }, 1250);
    },
    clear() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      inboxChanged = false;
    },
  };
}
