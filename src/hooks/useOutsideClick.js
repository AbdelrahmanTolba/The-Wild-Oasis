import { useCallback, useEffect, useRef } from "react";

export function useOutsideClick(handler) {
  const node = useRef(null);
  const mountedAt = useRef(0);

  // A callback ref records when the element actually appeared. The hook itself
  // also runs while its element is still closed, so the hook's own mount time
  // says nothing about when the thing being watched opened.
  const setRef = useCallback((element) => {
    node.current = element;
    if (element) mountedAt.current = performance.now();
  }, []);

  useEffect(
    function () {
      function handleClick(e) {
        if (!node.current) return;
        // The click that opened the element is still bubbling right now. It
        // happened before the element mounted, so it is not a click outside.
        if (e.timeStamp <= mountedAt.current) return;
        if (!node.current.contains(e.target)) handler();
      }

      document.addEventListener("click", handleClick);

      return () => document.removeEventListener("click", handleClick);
    },
    [handler]
  );

  return setRef;
}
