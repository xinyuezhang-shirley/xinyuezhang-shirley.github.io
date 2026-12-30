import { useLayoutEffect, useRef, type MouseEvent } from "react";

/**
 * A link followed from the middle of a tall page must start the next page at its top.
 * The Back button is left alone: the browser restores that position itself.
 * Put the returned handler on the page's outer element.
 */
export function useNextPageFromTop() {
  const followed = useRef(false);
  useLayoutEffect(
    () => () => {
      if (followed.current) window.scrollTo({ top: 0, behavior: "instant" });
    },
    [],
  );
  return (event: MouseEvent) => {
    if ((event.target as Element).closest('a[href^="/"]')) followed.current = true;
  };
}
