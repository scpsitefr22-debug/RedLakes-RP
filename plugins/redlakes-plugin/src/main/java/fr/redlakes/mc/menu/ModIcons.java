package fr.redlakes.mc.menu;

import java.util.Locale;

/**
 * Icônes tirées des mods du modpack (cartes d'accès SCP, radio, tablette…).
 * Mohist expose chaque objet de mod comme un Material nommé d'après son
 * identifiant (Material.normalizeName côté Mohist) : « scp:level5card »
 * devient SCP_LEVEL5CARD. Java pur : testable sans serveur.
 */
public final class ModIcons {

    public static final String REPORT = "scp:blank_document";
    public static final String OPERATION = "scp:info_tablet";
    public static final String MISSIONS = "scp:document_safe";
    public static final String CHANNEL = "scootys_scp_mod:radio";
    public static final String INTERCOM = "scpradio:radio";
    public static final String PHONE = "kens_rp:iphonex";

    private ModIcons() {
    }

    /** Même règle que Material.normalizeName de Mohist 1.12.2. */
    public static String materialName(String id) {
        return id.toUpperCase(Locale.ENGLISH).replaceAll("(:|\\s)", "_").replaceAll("\\W", "");
    }

    /** Carte d'accès SCP Lockdown du niveau d'habilitation (1 à 5). */
    public static String accessCard(int clearanceLevel) {
        return "scp:level" + Math.max(1, Math.min(5, clearanceLevel)) + "card";
    }
}
