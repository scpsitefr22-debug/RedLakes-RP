package fr.redlakes.mc.menu;

import fr.redlakes.mc.player.MinecraftSession;
import org.bukkit.ChatColor;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Mise en forme de la carte d'identité (IdentityCard) pour une icône ou le chat. */
final class Cards {

    private static final String RULE = ChatColor.DARK_RED + "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";

    private Cards() {
    }

    static List<String> lore(MinecraftSession session, UUID uuid) {
        List<String> lines = new ArrayList<>();
        lines.add(ChatColor.DARK_GRAY + IdentityCard.title(session));
        for (IdentityCard.Field field : IdentityCard.fields(session, uuid)) {
            lines.add(ChatColor.GRAY + field.label + " : " + valueColor(session, field) + field.value);
        }
        return lines;
    }

    /** Carte affichée dans le chat de quelqu'un. */
    static void send(Player to, MinecraftSession session, UUID uuid) {
        to.sendMessage(RULE);
        to.sendMessage(ChatColor.RED + "" + ChatColor.BOLD + IdentityCard.title(session).toUpperCase());
        to.sendMessage(ChatColor.WHITE + "" + ChatColor.BOLD + IdentityCard.name(session).toUpperCase());
        for (IdentityCard.Field field : IdentityCard.fields(session, uuid)) {
            to.sendMessage(ChatColor.GRAY + field.label + " : " + valueColor(session, field) + field.value);
        }
        to.sendMessage(RULE);
    }

    private static ChatColor valueColor(MinecraftSession session, IdentityCard.Field field) {
        if (!"Habilitation".equals(field.label)) {
            return ChatColor.WHITE;
        }
        // Mêmes couleurs que le nom au-dessus de la tête (PresentationManager).
        switch (session.grade.clearanceLevel) {
            case 5: return ChatColor.GOLD;
            case 4: return ChatColor.RED;
            case 3: return ChatColor.YELLOW;
            case 2: return ChatColor.AQUA;
            default: return ChatColor.GRAY;
        }
    }
}
