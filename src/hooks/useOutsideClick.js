import { useEffect, useRef } from "react";

export function useOutsideClick(handler) {
  const ref = useRef();
  // The click that opens a modal is still bubbling when this effect runs, so a
  // click older than the mount is never a click "outside" the new element.
  const mountedAt = useRef(performance.now());

  useEffect(
    function () {
      function handleClick(e) {
        if (e.timeStamp <= mountedAt.current) return;
        if (ref.current && !ref.current.contains(e.target)) handler();
      }
      document.addEventListener("click", handleClick);

      return () => document.removeEventListener("click", handleClick);
    },
    [handler]
  );
  return ref;
}
