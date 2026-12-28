import { z } from "zod";

import { routeHref, urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { aliasPersonalHref, libraryAuthHref } from "@/lib/auth-navigation";

type RouteLocation = { pathname: string; searchStr: string; hash: string };

export function libraryRootHref(location: RouteLocation, locale: string) {
  return routeHref(
    urlRegistry.web.library,
    { locale },
    { search: location.searchStr, hash: location.hash },
  );
}

// Recognise only previously published file routes; they now resolve into the Library root.
const legacyFileResource =
  /^(?:(?:workspace|library)\/)?files(?:\/([^/]+)(?:\/(edit|metadata|category|tags))?)?$/;
const personalResource =
  /^(?:account(?:\/(?:activity(?:\/[^/]+)?|notifications))?|activity(?:\/[^/]+)?|notifications)$/;

function resolveLegacyFile(fileRoute: RegExpMatchArray, location: RouteLocation, locale: string) {
  const [, id, action] = fileRoute;
  if (id === "create" && action) return undefined;
  if (!id) return libraryRootHref(location, locale);
  const search = new URLSearchParams(location.searchStr);
  if (id === "create") search.set("upload", "1");
  else if (z.uuid().safeParse(id).success) {
    search.set("fileId", id);
    if (action) search.set("fileAction", action);
  }
  return libraryRootHref(
    { ...location, searchStr: search.size ? `?${search.toString()}` : "" },
    locale,
  );
}

function resolveLegacyFolder(relative: string, location: RouteLocation, locale: string) {
  const folderRoute = relative.match(
    /^(?:(?:workspace|library)\/)?folders(?:\/(create|[^/]+)(?:\/(edit))?)?$/,
  );
  if (!folderRoute) return { matched: false } as const;
  const [, id, action] = folderRoute;
  if (id === "create" && action) return { matched: true, href: undefined } as const;
  if (!id || id === "create")
    return { matched: true, href: libraryRootHref(location, locale) } as const;
  if (!z.uuid().safeParse(id).success) return { matched: true, href: undefined } as const;
  const search = new URLSearchParams(location.searchStr);
  search.set("folderId", id);
  return {
    matched: true,
    href: libraryRootHref({ ...location, searchStr: `?${search.toString()}` }, locale),
  } as const;
}

function resolveLegacyLibraryIndex(
  relative: string,
  migrated: boolean,
  location: RouteLocation,
  locale: string,
) {
  if ((migrated && relative === "library") || relative === "library/settings")
    return libraryRootHref(location, locale);
  if (relative === "storage")
    return routeHref(
      urlRegistry.web.storage,
      { locale },
      { search: location.searchStr, hash: location.hash },
    );
  if (["stats", "workspace", "files"].includes(relative)) return libraryRootHref(location, locale);
  return undefined;
}

export function resolveLegacyWebHref(location: RouteLocation, locale: string) {
  const raw = location.pathname
    .slice(routeHref(urlRegistry.web.localeRoot, { locale }).length + 1)
    .replace(/\/$/, "");
  const migrated = raw === "file-management" || raw.startsWith("file-management/");
  const relative = migrated ? raw.replace(/^file-management/, "library") : raw;
  if (relative === "sign-in" || relative === "sign-up") {
    const search = new URLSearchParams(location.searchStr);
    return libraryAuthHref(
      locale,
      relative,
      search.get("returnTo") ?? undefined,
      search.get("redirect") ?? undefined,
    );
  }
  if (personalResource.test(relative)) return aliasPersonalHref(locale, location);
  const fileRoute = relative.match(legacyFileResource);
  if (fileRoute) return resolveLegacyFile(fileRoute, location, locale);
  const simple = resolveLegacyLibraryIndex(relative, migrated, location, locale);
  if (simple) return simple;
  const folder = resolveLegacyFolder(relative, location, locale);
  if (folder.matched) return folder.href;
  const taxonomy = relative.match(
    /^(?:(?:workspace|library(?:\/settings)?)\/)?(categories|tags(?:\/(?:create|(?!(?:create)(?:\/|$))[^/]+(?:\/edit)?))?)$/,
  );
  if (taxonomy) return libraryRootHref(location, locale);
  const history = relative.match(/^(?:(?:workspace|library)\/)?uploads(?:\/([^/]+))?$/);
  const options = { search: location.searchStr, hash: location.hash };
  try {
    if (history)
      return history[1]
        ? routeHref(
            urlRegistry.web.historyDetail,
            { locale, uploadId: decodeURIComponent(history[1]) },
            options,
          )
        : routeHref(urlRegistry.web.history, { locale }, options);
    if (migrated) {
      const child = urlNavigation.web.libraryChildren.find(
        (item) =>
          routeHref(item, { locale }).slice(
            routeHref(urlRegistry.web.localeRoot, { locale }).length + 1,
          ) === relative,
      );
      if (child) return routeHref(child, { locale }, options);
      const historyDetail = relative.match(/^library\/history\/([^/]+)$/);
      if (historyDetail?.[1])
        return routeHref(
          urlRegistry.web.historyDetail,
          { locale, uploadId: decodeURIComponent(historyDetail[1]) },
          options,
        );
    }
  } catch {
    return undefined;
  }
  return undefined;
}
