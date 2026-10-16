package fr.redlakes.mc.chat;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Choix de chat faits depuis les menus, en mémoire seulement (remis à zéro
 * au redémarrage du serveur) : canal par défaut de chaque joueur, et
 * destinataire d'un message privé en cours de saisie (« Message privé »
 * dans le menu d'interaction : le message suivant tapé dans le chat lui est
 * envoyé). Lu depuis le thread du chat, d'où les maps concurrentes.
 */
public final class ChatPreferences {

    /** Un message privé non écrit dans ce délai est abandonné. */
    public static final long WHISPER_TIMEOUT_MS = 60_000L;

    private final Map<UUID, ChatChannel> channels = new ConcurrentHashMap<>();
    private final Map<UUID, PendingWhisper> whispers = new ConcurrentHashMap<>();

    private static final class PendingWhisper {
        final UUID target;
        final long startedAt;

        PendingWhisper(UUID target, long startedAt) {
            this.target = target;
            this.startedAt = startedAt;
        }
    }

    public ChatChannel channelOf(UUID player) {
        ChatChannel channel = channels.get(player);
        return channel != null ? channel : ChatChannel.GLOBAL;
    }

    public void setChannel(UUID player, ChatChannel channel) {
        if (channel == null || channel == ChatChannel.GLOBAL) {
            channels.remove(player);
        } else {
            channels.put(player, channel);
        }
    }

    public void startWhisper(UUID from, UUID to, long now) {
        whispers.put(from, new PendingWhisper(to, now));
    }

    /** Destinataire du message privé en attente, retiré au passage ; null si aucun ou expiré. */
    public UUID takeWhisperTarget(UUID from, long now) {
        PendingWhisper pending = whispers.remove(from);
        if (pending == null || now - pending.startedAt > WHISPER_TIMEOUT_MS) {
            return null;
        }
        return pending.target;
    }

    public void cancelWhisper(UUID from) {
        whispers.remove(from);
    }
}
