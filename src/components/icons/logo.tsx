import type { SVGProps } from "react";

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 2a10 10 0 1 0 10 10H12V2z" fill="hsl(var(--primary))" stroke="none"/>
      <path d="M12 2a10 10 0 0 0-7.07 17.07" />
      <path d="M12 12L22 12" />
    </svg>
  );
}
