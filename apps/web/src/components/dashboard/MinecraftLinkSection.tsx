"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

interface Props {
  minecraftUuid?: string | null;
  minecraftUsername?: string | null;
  onLinked: () => Promise<unknown>;
}

/** Les comptes de développement ou importés portent un identifiant provisoire : pas encore reliés. */
function isRealUuid(uuid?: string | null) {
  return !!uuid && !uuid.startsWith("offline-") && !uuid.startsWith("dev-");
}

/**
 * Relie le compte du site au compte Minecraft, avec le code que le jeu affiche
 * (terminal personnel → « Relier mon compte »). Aucun pseudo à taper : c'est le
 * serveur Minecraft qui prouve l'identité.
 */
export function MinecraftLinkSection({ minecraftUuid, minecraftUsername, onLinked }: Props) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/auth/minecraft/link", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setCode("");
      await onLinked();
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        /Throttler|Too Many/i.test(message)
          ? "Trop d'essais. Attends une minute avant de recommencer."
          : message || "Liaison impossible pour le moment.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="minecraft" className="mb-8 scroll-mt-24 border-t border-line-strong pt-5">
      <h3 className="mb-3 text-[15px] font-semibold text-gray-100">Compte Minecraft</h3>
      {isRealUuid(minecraftUuid) ? (
        <p className="text-sm text-green-400">
          Relié à <span className="text-white">{minecraftUsername}</span>. Ton personnage te suit en jeu.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-gray-400">
            Relie ton compte pour retrouver ton personnage et ton grade en jeu.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-400">
            <li>Connecte-toi au serveur Minecraft.</li>
            <li>
              Ouvre le terminal (<span className="text-white">accroupi + F</span>) et clique sur{" "}
              <span className="text-white">Relier mon compte</span>.
            </li>
            <li>Recopie ici le code affiché. Il est valable 10 minutes.</li>
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="minecraft-code" className="sr-only">
              Code affiché en jeu
            </label>
            <input
              id="minecraft-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={12}
              autoComplete="off"
              spellCheck={false}
              placeholder="ABC-DEF"
              className="w-40 rounded border border-metal bg-black/40 px-3 py-2 font-mono text-base tracking-[0.2em] text-white outline-none focus:border-redlake/50"
            />
            <button
              type="submit"
              disabled={busy || code.replace(/[^A-Z0-9]/g, "").length < 6}
              className="rounded border border-redlake/40 bg-redlake/10 px-4 py-2 font-mono text-xs text-redlake-glow hover:text-white disabled:opacity-50"
            >
              {busy ? "Liaison…" : "Relier"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-redlake-glow">
              {error}
            </p>
          )}
          <p className="text-xs text-gray-500">
            N&apos;entre que le code affiché sur ton propre écran, jamais celui que quelqu&apos;un t&apos;envoie.
          </p>
        </form>
      )}
    </section>
  );
}
