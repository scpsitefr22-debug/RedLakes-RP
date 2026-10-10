/** Types de l'API « Ma faction » (/faction-management) — gestion par le chef et ses adjoints. */

export type LeaderRole = "ADMIN" | "CHEF" | "ADJOINT";

export const LEADER_ROLE_LABELS: Record<LeaderRole, string> = {
  ADMIN: "Administration",
  CHEF: "Chef de faction",
  ADJOINT: "Adjoint",
};

export interface LedFaction {
  slug: string;
  name: string;
  role: LeaderRole | null;
}

export interface ManagedGrade {
  id: string;
  slug: string;
  name: string;
  branch: string;
  sortOrder: number;
  clearanceLevel: number;
  pay: number | null;
  archived: boolean;
  updatedAt: string;
  playerCount: number;
  /** Sous le grade du responsable : il peut le déplacer, le retirer, le donner. */
  manageable: boolean;
}

export interface ManagedMember {
  playerId: string;
  userId: string;
  name: string;
  account: string | null;
  active: boolean;
  gradeId: string | null;
  gradeName: string;
  isChef: boolean;
  isDeputy: boolean;
  editable: boolean;
  lockedReason: string | null;
}

export interface FactionOverview {
  faction: {
    id: string;
    slug: string;
    name: string;
    color: string | null;
    tagline: string | null;
    description: string | null;
    history: string | null;
    objectives: string[];
    chef: { userId: string; name: string | null } | null;
    deputies: { userId: string; name: string | null }[];
  };
  viewer: {
    role: LeaderRole;
    gradeId: string | null;
    gradeName: string | null;
    canNameDeputies: boolean;
  };
  grades: ManagedGrade[];
  assignableGradeIds: string[];
  members: ManagedMember[];
}
