"use client";

const CHOIX = [
  { feminin: false, titre: "Au masculin", exemples: "Directeur, Chercheur, Lieutenant" },
  { feminin: true, titre: "Au féminin", exemples: "Directrice, Chercheuse, Lieutenante" },
];

/** Comment s'écrivent les titres du personnage : site, terminal en jeu et manche de la tenue. */
export function TitreChoix({
  value,
  onChange,
  disabled = false,
}: {
  value: boolean | null;
  onChange: (feminin: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-1 block font-mono text-xs text-gray-500">Titres du personnage</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {CHOIX.map((c) => (
          <label
            key={c.titre}
            className={`cursor-pointer rounded border px-3 py-2 transition-colors focus-within:border-redlake ${
              value === c.feminin ? "border-redlake bg-redlake/15" : "border-metal bg-black/40 hover:border-gray-500"
            }`}
          >
            <input
              type="radio"
              className="sr-only"
              checked={value === c.feminin}
              onChange={() => onChange(c.feminin)}
            />
            <span className="block text-sm text-white">{c.titre}</span>
            <span className="block text-xs text-gray-400">{c.exemples}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
