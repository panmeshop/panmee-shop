import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { SectionLoadingProgress } from "@/lib/section-loading";

export default function SectionLoading() {
  const { pathname, navigating } = useRouterState({
    select: (state) => ({ pathname: state.location.pathname, navigating: state.isLoading }),
  });
  const navigatingRef = useRef(navigating);
  navigatingRef.current = navigating;
  const [visible, setVisible] = useState(false);
  const [percent, setPercent] = useState(1);

  useLayoutEffect(() => {
    if (!pathname.startsWith("/dashboard")) {
      setVisible(false);
      return;
    }

    const progress = new SectionLoadingProgress();
    const originalFetch = window.fetch;
    let active = true;
    let lastActivity = Date.now();
    let closing = false;
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    setPercent(1);
    setVisible(true);

    const trackedFetch: typeof window.fetch = async (...args) => {
      if (!active || closing) return originalFetch.apply(window, args);
      progress.begin();
      lastActivity = Date.now();
      const settle = (ok: boolean) => {
        if (!active) return;
        progress.settle(ok);
        lastActivity = Date.now();
        setPercent(progress.percent);
      };
      try {
        const response = await originalFetch.apply(window, args);
        // Wait for the response body, not just its headers; leave the caller's body untouched.
        void response.clone().arrayBuffer().then(() => settle(response.ok), () => settle(false));
        return response;
      } catch (error) {
        settle(false);
        throw error;
      }
    };
    window.fetch = trackedFetch;

    const timer = setInterval(() => {
      if (closing || navigatingRef.current || progress.pending > 0 || Date.now() - lastActivity < 650) return;
      closing = true;
      // Existing page error handling stays in charge on failure; never claim 100% success.
      if (!progress.complete()) {
        setVisible(false);
        return;
      }
      setPercent(100);
      closeTimer = setTimeout(() => setVisible(false), 180);
    }, 80);

    return () => {
      active = false;
      clearInterval(timer);
      clearTimeout(closeTimer);
      if (window.fetch === trackedFetch) window.fetch = originalFetch;
    };
  }, [pathname]);

  useEffect(() => {
    const onSectionClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest("a") : null;
      if (!target || target.target === "_blank" || target.hasAttribute("download")) return;
      const url = new URL(target.href, window.location.href);
      if (url.origin !== window.location.origin || !url.pathname.startsWith("/dashboard")) return;
      setPercent(1);
      setVisible(true);
    };
    document.addEventListener("click", onSectionClick, true);
    return () => document.removeEventListener("click", onSectionClick, true);
  }, []);

  if (!visible) return null;
  return (
    <div className="section-loading-backdrop" role="dialog" aria-modal="true" aria-labelledby="section-loading-title" aria-describedby="section-loading-description">
      <div className="section-loading-popup">
        <h2 id="section-loading-title">Fetching Data...</h2>
        <div id="section-loading-description" aria-live="polite">
          <p>Please wait...</p>
          <p>{percent}% completed.</p>
        </div>
        <div className="section-loading-ring" role="progressbar" aria-label="Fetching data" aria-valuemin={1} aria-valuemax={100} aria-valuenow={percent} />
      </div>
    </div>
  );
}