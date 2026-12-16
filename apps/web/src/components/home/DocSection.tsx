import Link from "next/link";

/**
 * Section « de document » de l'accueil : un numéro de paragraphe (§ 1, § 2…)
 * et son intitulé dans la marge, le contenu à droite, séparés par un filet.
 * Remplace les gros titres en capitales + mini-étiquettes rouges.
 */
export function DocSection({
  num,
  label,
  action,
  children,
}: {
  num: number;
  label: string;
  action?: { label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-14 md:flex-row md:gap-12 md:py-16">
        <div className="shrink-0 font-mono text-[13px] leading-relaxed text-gray-500 md:w-48">
          <p>§ {num}</p>
          <h2 className="font-mono text-[13px] font-medium tracking-normal text-gray-200">{label}</h2>
          {action && (
            <Link
              href={action.href}
              className="mt-3 hidden text-gray-400 underline decoration-line-strong underline-offset-4 hover:text-white md:inline-block"
            >
              {action.label}
            </Link>
          )}
        </div>
        <div className="min-w-0 flex-1">
          {children}
          {action && (
            <Link
              href={action.href}
              className="mt-5 inline-block text-sm text-gray-300 underline decoration-line-strong underline-offset-4 hover:text-white md:hidden"
            >
              {action.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
