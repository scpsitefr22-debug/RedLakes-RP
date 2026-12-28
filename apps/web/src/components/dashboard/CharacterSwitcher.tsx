"use client";

import { useEffect, useState } from "react";
import { Trash2, UserPlus, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { TitreChoix } from "@/components/ui/TitreChoix";
import { getFactionTheme } from "@/lib/faction-theme";

interface Character {
  id: string;
  grade: string;
  gradeTitre?: string;
  faction: string;
  factionInfo?: { slug: string } | null;
  rpFirstName: string | null;
  rpLastName: string | null;
  createdAt: string;
  isActive: boolean;
}

export function CharacterSwitcher({
  onSwitched,
  canDelete = false,
}: {
  onSwitched?: () => void;
  canDelete?: boolean;
}) {
  const [characters, setCharacters] = useState<Character[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newFeminin, setNewFeminin] = useState<boolean | null>(null);

  const load = () => {
    apiFetch<Character[]>("/players/me/characters")
      .then(setCharacters)
      .catch(() => setCharacters([]));
  };

  useEffect(load, []);

  const activate = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/players/me/characters/${id}/activate`, { method: "POST" });
      load();
      onSwitched?.();
    } catch {
      setError("Impossible de changer de personnage.");
    } finally {
      setBusy(false);
    }
  };

  const deleteCharacter = async (id: string, name: string) => {
    if (!confirm(`Supprimer définitivement le personnage "${name}" ? Cette action est irréversible.`)) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/players/me/characters/${id}`, { method: "DELETE" });
      load();
      onSwitched?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de supprimer ce personnage.");
    } finally {
      setBusy(false);
    }
  };

  const createCharacter = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/players/me/characters", {
        method: "POST",
        body: JSON.stringify({
          rpFirstName: newFirstName.trim() || undefined,
          rpLastName: newLastName.trim() || undefined,
          titreFeminin: newFeminin ?? undefined,
        }),
      });
      setNewFirstName("");
      setNewLastName("");
      setNewFeminin(null);
      setCreating(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer un personnage.");
    } finally {
      setBusy(false);
    }
  };

  if (characters === null) return null;

  return (
    <section className="mb-8 panel-flat rounded-lg p-6">
      <h3 className="mb-4 flex items-center gap-2 font-bold text-white">
        <Users className="h-5 w-5 text-redlake-glow" />
        Vos personnages
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {characters.map((c) => {
          const theme = getFactionTheme(c.factionInfo?.slug);
          const name =
            [c.rpFirstName, c.rpLastName].filter(Boolean).join(" ") || "Sans identité RP";
          return (
            <div
              key={c.id}
              role="button"
              tabIndex={0}
              onClick={() => !c.isActive && activate(c.id)}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !c.isActive) activate(c.id);
              }}
              aria-disabled={busy || c.isActive}
              className={`relative rounded-lg border p-4 text-left transition-colors ${
                busy || c.isActive ? "cursor-default" : "cursor-pointer"
              }`}
              style={{
                borderColor: c.isActive ? theme.color : "var(--metal)",
                background: c.isActive ? `${theme.color}14` : "transparent",
              }}
            >
              <div className="flex items-start justify-between gap-2 pr-5">
                <p className="text-sm font-bold text-white">{name}</p>
                {c.isActive && (
                  <span
                    className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase"
                    style={{ borderColor: theme.color, color: theme.color }}
                  >
                    Actif
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-400">
                {c.gradeTitre ?? c.grade} — {theme.label}
              </p>
              {!c.isActive && (
                <p className="mt-2 font-mono text-[10px] text-gray-600">
                  Cliquer pour activer
                </p>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteCharacter(c.id, name);
                  }}
                  disabled={busy}
                  title="Supprimer ce personnage (staff)"
                  className="absolute right-2 top-2 rounded border border-transparent p-1 text-gray-600 transition-colors hover:border-red-400/40 hover:text-red-400 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {creating ? (
        <div className="mt-4 rounded border border-metal p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-mono text-xs text-gray-500">Prénom RP</span>
              <input
                type="text"
                value={newFirstName}
                onChange={(e) => setNewFirstName(e.target.value)}
                maxLength={32}
                placeholder="Jean"
                className="w-full rounded border border-metal bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-redlake/50"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-xs text-gray-500">Nom RP</span>
              <input
                type="text"
                value={newLastName}
                onChange={(e) => setNewLastName(e.target.value)}
                maxLength={32}
                placeholder="Dupont"
                className="w-full rounded border border-metal bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-redlake/50"
              />
            </label>
          </div>
          <div className="mt-3">
            <TitreChoix value={newFeminin} onChange={setNewFeminin} disabled={busy} />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={createCharacter}
              disabled={busy || newFeminin === null}
              className="rounded border border-redlake/40 bg-redlake/10 px-4 py-2 font-mono text-xs text-redlake-glow hover:text-white disabled:opacity-50"
            >
              {busy ? "Création…" : "Confirmer"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              disabled={busy}
              className="rounded border border-metal px-4 py-2 font-mono text-xs text-gray-500 hover:text-white"
            >
              Annuler
            </button>
          </div>
          <p className="mt-2 font-mono text-[10px] text-gray-600">
            Le prénom et le nom sont facultatifs : vous pouvez les renseigner plus tard.
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          disabled={busy || characters.length >= 5}
          className="mt-4 flex items-center gap-2 rounded border border-metal px-4 py-2 font-mono text-xs text-gray-400 transition-colors hover:border-redlake hover:text-white disabled:opacity-50"
        >
          <UserPlus className="h-3.5 w-3.5" />
          {characters.length >= 5 ? "Maximum atteint (5)" : "Créer un nouveau personnage"}
        </button>
      )}
      {error && <p className="mt-2 font-mono text-xs text-redlake-glow">{error}</p>}
      <p className="mt-3 font-mono text-[10px] text-gray-600">
        Activer un personnage change votre faction/grade partout sur le site
        (intranet, rapports, dossier). Vos autres personnages gardent leur
        propre historique.
      </p>
    </section>
  );
}
