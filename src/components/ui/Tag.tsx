type TagProps = {
  children: string;
  className?: string;
};

export default function Tag({ children, className = "" }: TagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono text-[11px] leading-none text-muted ${className}`}
    >
      {children}
    </span>
  );
}
