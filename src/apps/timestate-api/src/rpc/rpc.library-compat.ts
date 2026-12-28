const libraryMetrics = /^(files|folders|uploads|metadata|categories|tags)$/;

function canonicalPath(path: string): string {
  if (/^\/api\/rest\/(files|folders|uploads|categories|tags)(\/|$)/.test(path)) {
    return path.replace("/api/rest/", "/api/rest/library/");
  }
  const restMetric = /^\/api\/rest\/stats\/([^/]+)$/.exec(path);
  if (restMetric && libraryMetrics.test(restMetric[1] ?? "")) {
    return path.replace("/api/rest/stats/", "/api/rest/library/stats/");
  }
  if (/^\/api\/rpc\/privateFiles\//.test(path)) {
    return path.replace("/api/rpc/privateFiles/", "/api/rpc/library/");
  }
  const rpcMetric = /^\/api\/rpc\/stats\/([^/]+)$/.exec(path);
  if (rpcMetric && libraryMetrics.test(rpcMetric[1] ?? "")) {
    return path.replace("/api/rpc/stats/", "/api/rpc/library/stats/");
  }
  return path;
}

/** Preserve existing HTTP clients without duplicate router procedures or OpenAPI operations. */
export function rewriteLibraryUrl(url: string): string {
  const queryStart = url.indexOf("?");
  if (queryStart === -1) return canonicalPath(url);
  return canonicalPath(url.slice(0, queryStart)) + url.slice(queryStart);
}
