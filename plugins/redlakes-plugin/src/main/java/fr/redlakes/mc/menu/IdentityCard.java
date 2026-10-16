package fr.redlakes.mc.menu;

import fr.redlakes.mc.chat.ChatIdentity;
import fr.redlakes.mc.player.MinecraftSession;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Carte d'identité RP du personnage, mêmes règles que la carte du site
 * (apps/web/src/app/dashboard/page.tsx) : carte d'accès avec habilitation
 * pour la Fondation, carte d'identité municipale sans habilitation pour la
 * ville (qui ignore tout du Site-12), carte de membre pour les autres.
 * Matricule = 6 derniers caractères de l'UUID Minecraft, comme sur le site.
 * Le pseudo Minecraft n'y figure pas : la carte est montrée en RP.
 * Java pur (aucune couleur ici, voir Cards) : testable directement.
 */
public final class IdentityCard {

    /** Miroir de isCityFaction (apps/web/src/lib/faction-stats.ts). */
    private static final Set<String> CITY_FACTIONS =
            new HashSet<>(Arrays.asList("civil", "gouvernement", "police", "crime"));

    /** Une ligne « libellé : valeur » de la carte. */
    public static final class Field {
        public final String label;
        public final String value;

        Field(String label, String value) {
            this.label = label;
            this.value = value;
        }
    }

    private IdentityCard() {
    }

    public static String matricule(UUID uuid) {
        String compact = uuid.toString().replace("-", "");
        return compact.substring(compact.length() - 6).toUpperCase();
    }

    private static String factionSlug(MinecraftSession session) {
        return session.faction != null ? session.faction.slug : null;
    }

    public static boolean isFoundation(MinecraftSession session) {
        return "fondation".equals(factionSlug(session));
    }

    public static boolean isCity(MinecraftSession session) {
        String slug = factionSlug(session);
        return slug == null || CITY_FACTIONS.contains(slug);
    }

    /** L'habilitation n'apparaît pas sur une carte de la ville. */
    public static boolean showsClearance(MinecraftSession session) {
        return !isCity(session) && session.grade != null;
    }

    public static String title(MinecraftSession session) {
        if (isFoundation(session)) {
            return "Fondation SCP — Carte d'accès — Site-12";
        }
        if (isCity(session)) {
            return "Ville de Redlakes — Carte d'identité";
        }
        return session.faction.name + " — Carte de membre";
    }

    public static String name(MinecraftSession session) {
        return ChatIdentity.rpName(session, "Inconnu");
    }

    /** Lignes sous le nom, dans l'ordre de la carte du site. */
    public static List<Field> fields(MinecraftSession session, UUID uuid) {
        List<Field> fields = new ArrayList<>();
        if (session.grade != null && notBlank(session.grade.name)) {
            fields.add(new Field("Grade", session.grade.name));
        }
        if (session.department != null && notBlank(session.department.name)) {
            fields.add(new Field("Département", session.department.name));
        }
        if (session.team != null && notBlank(session.team.name)) {
            fields.add(new Field("Équipe", session.team.name));
        }
        if (showsClearance(session)) {
            fields.add(new Field("Habilitation", "Niveau " + session.grade.clearanceLevel));
        }
        fields.add(new Field("Matricule", matricule(uuid)));
        return fields;
    }

    private static boolean notBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }
}
