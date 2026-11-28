import { PageTransition } from "@/components/PageTransition";

/** Re-mounts on every navigation (a layout doesn't), which is what lets each page animate in and out. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
