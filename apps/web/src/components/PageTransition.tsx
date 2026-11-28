import { ViewTransition, type ReactNode } from "react";

/**
 * Wraps a page so route changes animate. Links tagged `nav-forward` (going deeper, e.g. a card
 * to its detail page) slide in from the side; `nav-back` (breadcrumbs, "← All properties") slide
 * back; every other navigation crossfades. Must sit in each page.tsx: layouts never re-mount.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const motion = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" };
  return (
    <ViewTransition enter={motion} exit={motion} default="none">
      {children}
    </ViewTransition>
  );
}
