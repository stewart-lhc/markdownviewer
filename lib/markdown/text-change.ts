// Compare long unchanged ranges in native string operations. The final short
// scan pins the edit to exact UTF-16 offsets, including repeated characters.
export function commonTextEdges(previous: string, next: string) {
  const limit = Math.min(previous.length, next.length);
  const step = 4096;
  let prefix = 0;
  while (
    prefix + step <= limit &&
    next.startsWith(previous.slice(prefix, prefix + step), prefix)
  ) {
    prefix += step;
  }
  while (prefix < limit && previous.charCodeAt(prefix) === next.charCodeAt(prefix)) {
    prefix++;
  }

  let suffix = 0;
  const remaining = limit - prefix;
  while (
    suffix + step <= remaining &&
    next.endsWith(previous.slice(previous.length - suffix - step, previous.length - suffix), next.length - suffix)
  ) {
    suffix += step;
  }
  while (
    suffix < remaining &&
    previous.charCodeAt(previous.length - suffix - 1) === next.charCodeAt(next.length - suffix - 1)
  ) {
    suffix++;
  }
  return { prefix, suffix };
}
