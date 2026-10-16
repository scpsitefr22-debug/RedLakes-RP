package fr.redlakes.mc.chat;

import fr.redlakes.mc.RedLakesPlugin;
import fr.redlakes.mc.player.MinecraftSession;
import org.bukkit.Bukkit;
import org.bukkit.ChatColor;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.AsyncPlayerChatEvent;

import java.util.UUID;

/**
 * Chat normal (§17). Trois cas, sans commande à taper :
 * 1. un message privé est en cours depuis le menu d'interaction → le message part en privé ;
 * 2. le joueur a choisi un canal dans son terminal (accroupi + F) → le message part sur ce canal ;
 * 3. sinon, chat général reformaté avec l'identité RP.
 * Lit uniquement le cache déjà rempli par SessionSyncService — jamais
 * d'appel réseau ici (§58-59). Les envois vers un canal repassent par le
 * thread principal (ce gestionnaire tourne sur le thread du chat).
 */
public final class ChatFormatListener implements Listener {

    private final RedLakesPlugin plugin;

    public ChatFormatListener(RedLakesPlugin plugin) {
        this.plugin = plugin;
    }

    // HIGHEST : le format doit rester le dernier appliqué si un autre plugin
    // de chat tente aussi d'écrire dessus (vérifié pour ChatManager, qui a
    // son propre formatage RP explicitement désactivé sur ce serveur).
    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onChat(AsyncPlayerChatEvent event) {
        Player player = event.getPlayer();
        UUID id = player.getUniqueId();
        String message = event.getMessage();
        ChatPreferences prefs = plugin.getChatPreferences();

        UUID whisperTo = prefs.takeWhisperTarget(id, System.currentTimeMillis());
        if (whisperTo != null) {
            event.setCancelled(true);
            Bukkit.getScheduler().runTask(plugin, () -> {
                if (message.trim().equalsIgnoreCase("annuler")) {
                    player.sendMessage(ChatColor.GRAY + "Message privé annulé.");
                    return;
                }
                plugin.getWhisperCommand().whisper(player, Bukkit.getPlayer(whisperTo), message);
            });
            return;
        }

        MinecraftSession session = plugin.getSessionCache().getStale(id);
        ChatChannel channel = prefs.channelOf(id);
        if (channel != ChatChannel.GLOBAL) {
            event.setCancelled(true);
            if (!channel.isAvailable(session, player.hasPermission("redlakes.staff"))) {
                // Jamais de repli silencieux vers le général : le message pouvait être confidentiel.
                prefs.setChannel(id, ChatChannel.GLOBAL);
                player.sendMessage(ChatColor.RED + "Le canal « " + channel.label + " » n'est plus disponible : "
                        + "message non envoyé. Tu repasses sur le canal Général.");
                return;
            }
            Bukkit.getScheduler().runTask(plugin, () -> plugin.getChannelCommand().send(channel, player, message));
            return;
        }

        if (session == null || !session.hasCharacter) {
            return;
        }

        String rpName = ChatIdentity.rpName(session, player.getName());
        String tag = ChatIdentity.tag(session);
        String header = tag + ChatColor.WHITE + rpName + ChatColor.GRAY + " : " + ChatColor.WHITE;

        // %2$s reste le seul emplacement de substitution — echapper tout '%'
        // venant des donnees CORE (nom RP/departement) pour ne pas casser
        // String.format cote Bukkit.
        event.setFormat(header.replace("%", "%%") + "%2$s");
    }
}
