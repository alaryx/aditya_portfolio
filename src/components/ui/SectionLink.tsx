import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** "See all" link used at the end of home-page previews. */
export default function SectionLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-md border-b border-border pb-1 text-sm font-semibold text-foreground transition-colors hover:border-accent"
    >
      {children}
      <ArrowRight className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
