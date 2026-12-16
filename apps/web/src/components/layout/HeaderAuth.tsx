"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, Terminal, Lock } from "lucide-react";
import { usePlayerSession } from "@/hooks/usePlayerSession";
import { apiFetch } from "@/lib/api";
import { NotificationBell } from "@/components/platform/NotificationBell";

export function HeaderAuth() {
  const router = useRouter();
  const { loading, authenticated, displayName, username, role, matricule, clearanceLevel } = usePlayerSession();
  const isStaff = role === "STAFF" || role === "ADMIN";

  const logout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    router.push("/connexion");
    router.refresh();
  };

  if (loading) {
    return (
      <span className="label-mono hidden h-9 items-center border border-line px-3 text-[10px] text-gray-600 sm:flex">
        …
      </span>
    );
  }

  if (!authenticated) {
    return (
      <Link
        href="/connexion"
        className="hidden h-9 w-9 items-center justify-center border border-line text-gray-400 transition-colors hover:border-line-strong hover:text-white sm:flex"
        aria-label="Connexion agent"
        title="Terminal d'habilitation"
      >
        <User className="h-4 w-4" />
      </Link>
    );
  }

  return (
    <div className="hidden items-center gap-2 sm:flex">
      <Link
        href="/dashboard"
        className="flex h-9 max-w-[190px] items-center gap-2 border border-line px-3 font-mono text-[13px] text-gray-200 transition-colors hover:border-line-strong hover:text-white"
        title={matricule ? `Dossier personnel — ${displayName ?? username ?? ""}` : "Mon espace"}
      >
        {matricule ? (
          <>
            <span>{matricule}</span>
            {clearanceLevel != null && <span className="text-gray-500">· Niv. {clearanceLevel}</span>}
          </>
        ) : (
          <span className="truncate">{displayName ?? username ?? "Mon espace"}</span>
        )}
      </Link>
      <Link
        href="/intranet"
        className="flex h-9 w-9 items-center justify-center border border-line text-gray-400 transition-colors hover:border-line-strong hover:text-white"
        title="Intranet Site-12" aria-label="Intranet Site-12"
      >
        <Terminal className="h-4 w-4" />
      </Link>
      {isStaff && (
        <Link
          href="/staff"
          className="flex h-9 w-9 items-center justify-center border border-line text-gray-400 transition-colors hover:border-line-strong hover:text-white"
          title="Tableau de bord staff" aria-label="Tableau de bord staff"
        >
          <Lock className="h-4 w-4" />
        </Link>
      )}
      <NotificationBell />
      <button
        type="button"
        onClick={logout}
        className="flex h-9 w-9 items-center justify-center border border-line text-gray-500 transition-colors hover:border-line-strong hover:text-white"
        title="Déconnexion" aria-label="Déconnexion"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
