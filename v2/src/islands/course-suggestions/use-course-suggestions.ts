import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";

/** Where a course search box's suggestions are. */
export type CourseSuggestionsState =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly courses: readonly CourseSuggestion[] }
  | { readonly kind: "failed" };

export interface CourseSuggestions {
  readonly state: CourseSuggestionsState;
  /** Asks for the text's courses after a short pause; empty text clears. */
  readonly search: (text: string) => void;
  /** Drops a pending or running search, keeping what is shown. */
  readonly cancel: () => void;
  /** Drops a pending or running search and clears the suggestions. */
  readonly reset: () => void;
}

const debounceMs = 80;

/**
 * Course suggestions for a picker's search box: the compare picker and the
 * shortlist's add-a-course box. Each keystroke waits 80 ms and cancels the
 * search before it, so only the last text's courses arrive. `onSettle`
 * hears the courses, or undefined when the search failed.
 */
export function useCourseSuggestions({
  limit,
  client,
  onSettle,
}: {
  readonly limit: number;
  readonly client?: BrowserApi | undefined;
  readonly onSettle: (courses: readonly CourseSuggestion[] | undefined) => void;
}): CourseSuggestions {
  const [state, setState] = useState<CourseSuggestionsState>({
    kind: "idle",
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(client);
  const onSettleRef = useRef(onSettle);
  onSettleRef.current = onSettle;

  useEffect(() => {
    clientRef.current = client;
  }, [client]);

  // Stable, so an effect can list them without running again.
  const cancel = useCallback(() => {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    cancel();
    setState({ kind: "idle" });
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  const search = useCallback(
    (text: string) => {
      cancel();
      const trimmed = text.trim();
      if (trimmed === "") {
        setState({ kind: "idle" });
        return;
      }
      setState({ kind: "loading" });
      timerRef.current = setTimeout(() => {
        const controller = new AbortController();
        requestRef.current = controller;
        clientRef.current ??= createBrowserApi();
        void clientRef.current.suggest(trimmed, controller.signal, limit).then(
          (result) => {
            if (controller.signal.aborted) {
              return;
            }
            setState({ kind: "ready", courses: result.courses });
            onSettleRef.current(result.courses);
          },
          () => {
            if (!controller.signal.aborted) {
              setState({ kind: "failed" });
              onSettleRef.current(undefined);
            }
          },
        );
      }, debounceMs);
    },
    [cancel, limit],
  );

  return { state, search, cancel, reset };
}
