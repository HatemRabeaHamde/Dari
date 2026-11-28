import type { ReactElement } from "react";
import type { IconName } from "./catalog";

const svc: Record<IconName, ReactElement> = {
  doc: <path d="M17.42 6.42L13.75 2.75H5.5v16.5h11.92V6.42zM13.75 2.75v3.67h3.67M8.25 11h6.42M8.25 14.67h4.58" />,
  compass: <path d="M11 2.75V5.5m0 0l-3.3 8.25M11 5.5l3.3 8.25M7.7 13.75L5.5 19.25m2.2-5.5h6.6m0 0l2.2 5.5" />,
  plans: <path d="M3.67 9.17h6.41v9.16m0-5.5h8.25M13.75 3.67v5.5M3.67 3.67h14.66v14.66H3.67V3.67z" />,
  helmet: <path d="M3.67 14.67a7.33 7.33 0 0 1 14.66 0M9.17 7.33V4.58h3.66v2.75M2.75 14.67h16.5v2.75H2.75v-2.75z" />,
  person: <path d="M3.67 19.25c0-3.67 3.3-5.96 7.33-5.96s7.33 2.29 7.33 5.96M11 11a3.67 3.67 0 1 0 0-7.33A3.67 3.67 0 0 0 11 11z" />,
  tile: <path d="M11 2.75l2.75 5.5 5.5 2.75-5.5 2.75L11 19.25l-2.75-5.5-5.5-2.75 5.5-2.75L11 2.75zm0 5.96a2.29 2.29 0 1 0 0 4.58 2.29 2.29 0 0 0 0-4.58z" />,
};

export function ServiceIcon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 22 22" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {svc[name]}
    </svg>
  );
}
