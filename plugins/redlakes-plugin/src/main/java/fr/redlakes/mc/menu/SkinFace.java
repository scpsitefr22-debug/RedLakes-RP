package fr.redlakes.mc.menu;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Où le client range le skin d'un joueur, pour en afficher le visage dans
 * une fenêtre : le jeu enregistre chaque skin téléchargé sous
 * « skins/&lt;nom du fichier de textures.minecraft.net&gt; » (SkinManager),
 * et les joueurs sans skin ont Steve ou Alex (DefaultPlayerSkin).
 * Java pur, testable.
 */
public final class SkinFace {

    private static final Pattern SKIN_URL =
            Pattern.compile("\"SKIN\"\\s*:\\s*\\{[^}]*?\"url\"\\s*:\\s*\"([^\"]+)\"");

    private SkinFace() {
    }

    /**
     * @param texturesProperty valeur (base64) de la propriété « textures » du profil, ou null
     */
    public static String textureLocation(String texturesProperty, UUID uuid) {
        String hash = skinHash(texturesProperty);
        if (hash != null) {
            return "skins/" + hash;
        }
        return (uuid.hashCode() & 1) == 1 ? "minecraft:textures/entity/alex.png" : "minecraft:textures/entity/steve.png";
    }

    static String skinHash(String texturesProperty) {
        if (texturesProperty == null || texturesProperty.isEmpty()) {
            return null;
        }
        String json;
        try {
            json = new String(Base64.getDecoder().decode(texturesProperty), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return null;
        }
        Matcher matcher = SKIN_URL.matcher(json);
        if (!matcher.find()) {
            return null;
        }
        String url = matcher.group(1);
        String hash = url.substring(url.lastIndexOf('/') + 1);
        return hash.matches("[0-9a-fA-F]+") ? hash : null;
    }
}
