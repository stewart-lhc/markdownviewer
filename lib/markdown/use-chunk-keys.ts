import { useLayoutEffect, useMemo, useRef } from "react";
import type { MarkdownChunk } from "./split-markdown";

// Preserve mounted diagrams, code blocks and copy buttons when blocks are
// inserted above them. Only a committed render may change the key history.
export function useChunkKeys(chunks: MarkdownChunk[]) {
  const committed = useRef<{ chunks: MarkdownChunk[]; keys: number[]; next: number }>({
    chunks: [], keys: [], next: 0
  });
  const result = useMemo(() => {
    const previous = committed.current;
    if (chunks.length === previous.chunks.length) {
      return { ...previous, chunks };
    }

    const keys: number[] = new Array(chunks.length);
    let next = previous.next;
    const shared = Math.min(previous.chunks.length, chunks.length);
    let prefix = 0;
    while (prefix < shared && chunks[prefix].markdown === previous.chunks[prefix].markdown) {
      keys[prefix] = previous.keys[prefix];
      prefix++;
    }
    let suffix = 0;
    while (suffix < shared - prefix && chunks.at(-1 - suffix)?.markdown === previous.chunks.at(-1 - suffix)?.markdown) {
      keys[chunks.length - 1 - suffix] = previous.keys[previous.keys.length - 1 - suffix];
      suffix++;
    }
    for (let i = prefix; i < chunks.length - suffix; i++) {
      keys[i] = i < previous.keys.length - suffix ? previous.keys[i] : next++;
    }
    return { chunks, keys, next };
  }, [chunks]);
  useLayoutEffect(() => {
    committed.current = result;
  }, [result]);
  return result.keys;
}
