package fr.redlakes.mc.chat;

import fr.redlakes.mc.player.MinecraftSession;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Choix de canal et message privé en cours, faits depuis les menus. */
class ChatPreferencesTest {

    private static final UUID A = UUID.randomUUID();
    private static final UUID B = UUID.randomUUID();

    @Test
    void everyoneStartsOnTheGeneralChannel() {
        ChatPreferences prefs = new ChatPreferences();

        assertEquals(ChatChannel.GLOBAL, prefs.channelOf(A));
        prefs.setChannel(A, ChatChannel.LOCAL);
        assertEquals(ChatChannel.LOCAL, prefs.channelOf(A));
        assertEquals(ChatChannel.GLOBAL, prefs.channelOf(B));
        prefs.setChannel(A, ChatChannel.GLOBAL);
        assertEquals(ChatChannel.GLOBAL, prefs.channelOf(A));
    }

    @Test
    void aPendingWhisperIsUsedOnceThenForgotten() {
        ChatPreferences prefs = new ChatPreferences();

        prefs.startWhisper(A, B, 1_000L);
        assertEquals(B, prefs.takeWhisperTarget(A, 5_000L));
        assertNull(prefs.takeWhisperTarget(A, 6_000L));
    }

    @Test
    void aWhisperNotWrittenInTimeIsDropped() {
        ChatPreferences prefs = new ChatPreferences();

        prefs.startWhisper(A, B, 0L);
        assertNull(prefs.takeWhisperTarget(A, ChatPreferences.WHISPER_TIMEOUT_MS + 1));
    }

    @Test
    void channelsWithoutRecipientsAreNotOffered() {
        MinecraftSession session = new MinecraftSession();
        session.hasCharacter = true;
        session.faction = new MinecraftSession.Faction();
        session.faction.id = "fondation-id";

        assertTrue(ChatChannel.FACTION.isAvailable(session, false));
        assertFalse(ChatChannel.DEPARTMENT.isAvailable(session, false));
        assertFalse(ChatChannel.OPERATION.isAvailable(session, false));
        assertFalse(ChatChannel.STAFF.isAvailable(session, false));
        assertTrue(ChatChannel.STAFF.isAvailable(session, true));
        assertTrue(ChatChannel.GLOBAL.isAvailable(null, false));
        assertFalse(ChatChannel.LOCAL.isAvailable(null, false));
    }
}
