/** Split on the first `.`; undefined when either segment would be empty. */
export function splitFirstDot(value: string): readonly [string, string] | undefined {
  const dot = value.indexOf(".");
  if (dot <= 0 || dot === value.length - 1) {
    return undefined;
  }
  return [value.slice(0, dot), value.slice(dot + 1)];
}
