import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  kicker: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  align?: "left" | "center";
  action?: { label: string; href: string };
  className?: string;
}

export function SectionHeader({
  kicker,
  title,
  description,
  align = "left",
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-12 flex flex-wrap items-end justify-between gap-4",
        align === "center" && "flex-col items-center text-center",
        className
      )}
    >
      <div className={cn(align === "center" && "max-w-2xl")}>
        <p className={cn("mb-3 flex items-center gap-2 font-mono text-xs text-gray-500", align === "center" && "justify-center")}>
          
          {kicker}
        </p>
        <h2 className="font-display text-4xl font-bold leading-[0.95] text-[#ece8de] sm:text-5xl">
          {title}
        </h2>
        {description && (
          <p className="mt-4 max-w-2xl leading-relaxed text-gray-400">{description}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className="flex shrink-0 items-center gap-1.5 border-b border-line pb-1 text-sm text-gray-400 transition-colors hover:border-gray-400 hover:text-white"
        >
          {action.label} <ArrowRight className="h-3 w-3" />
        </Link>
      )}
    </div>
  );
}
