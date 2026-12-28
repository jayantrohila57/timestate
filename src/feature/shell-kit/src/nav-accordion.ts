import { useEffect, useState } from "react";

/** Keep the selected route's disclosure pinned and allow only one preview group. */
export function useNavAccordion<Path extends string>(active: Path | undefined) {
  const [state, setState] = useState<{ active: Path | undefined; preview: Path | undefined }>(
    () => ({ active, preview: undefined }),
  );
  const preview = state.active === active ? state.preview : undefined;
  useEffect(() => {
    if (state.active !== active) setState({ active, preview: undefined });
  }, [active, state.active]);
  function toggle(path: Path) {
    if (path === active) return;
    setState((previous) => ({
      active,
      preview: previous.active === active && previous.preview === path ? undefined : path,
    }));
  }
  return { preview, toggle };
}
