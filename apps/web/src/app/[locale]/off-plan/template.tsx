import { PageTransition } from "@/components/PageTransition";

/**
 * The [locale] template only re-mounts when the top-level section changes (home → properties).
 * This one re-mounts between the list and a detail page inside this section, so those animate too.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
