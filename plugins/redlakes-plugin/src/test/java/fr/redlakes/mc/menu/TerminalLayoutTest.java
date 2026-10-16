package fr.redlakes.mc.menu;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collections;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Fenêtre du terminal : tout tient dans le cadre, textes coupés, clics reliés au bon bouton. */
class TerminalLayoutTest {

    private static TerminalLayout.Screen fullScreen() {
        TerminalLayout.Screen screen = new TerminalLayout.Screen();
        screen.subtitle = "Terminal personnel — Site-12";
        screen.clock = "16:42";
        screen.status = "§7Liaison CORE §a●";
        screen.card.name = "Jean-Baptiste de La Rochefoucauld-Montmorency";
        screen.card.grade = "Chercheur principal en anomalies";
        screen.card.department = "Département scientifique";
        screen.card.matricule = "A1B2C3";
        screen.card.clearance = 4;
        screen.card.face = "skins/abc123";
        for (int i = 0; i < 9; i++) {
            screen.rows.add(TerminalLayout.Row.of("row" + i, i, "Une action au libellé beaucoup trop long " + i,
                    i % 2 == 0 ? "Valeur" : "", TerminalLayout.GRAY, Collections.singletonList("aide")));
        }
        return screen;
    }

    @Test
    void everythingStaysInsideTheWindowAndTextsFitTheirBoxes() {
        for (boolean compact : new boolean[] {false, true}) {
            TerminalLayout.Screen screen = fullScreen();
            screen.compact = compact;
            Window<String> window = TerminalLayout.build(screen);
            for (Window.Part part : window.parts()) {
                assertTrue(part.x >= 0 && part.y >= 0, "position négative");
                assertTrue(part.x + part.width <= TerminalLayout.WIDTH, "dépasse à droite : x=" + part.x);
                assertTrue(part.y + part.height <= TerminalLayout.HEIGHT, "dépasse en bas : y=" + part.y);
                if (part instanceof Window.Text && part.height == 10) {
                    Window.Text text = (Window.Text) part;
                    assertTrue(FontWidth.width(text.text) <= text.width, "texte trop large : " + text.text);
                }
            }
        }
    }

    @Test
    void rowsAreCappedAndEachButtonCarriesItsAction() {
        Window<String> normal = TerminalLayout.build(fullScreen());
        long buttons = normal.parts().stream().filter(p -> p instanceof Window.Button).count();
        assertEquals(TerminalLayout.MAX_ROWS + 1, buttons, "7 lignes + le bouton du pied");

        TerminalLayout.Screen compactScreen = fullScreen();
        compactScreen.compact = true;
        Window<String> compact = TerminalLayout.build(compactScreen);
        assertEquals(TerminalLayout.MAX_COMPACT_ROWS + 1,
                compact.parts().stream().filter(p -> p instanceof Window.Button).count());

        for (int id = 0; id < normal.parts().size(); id++) {
            if (normal.parts().get(id) instanceof Window.Button) {
                String action = normal.actionOf(id);
                assertTrue(action.startsWith("row") || action.equals("close"), action);
            } else {
                assertNull(normal.actionOf(id));
            }
        }
        assertNull(normal.actionOf(-1));
        assertNull(normal.actionOf(normal.parts().size()));
    }

    @Test
    void disabledRowsAreNotButtons() {
        TerminalLayout.Screen screen = new TerminalLayout.Screen();
        screen.rows.add(new TerminalLayout.Row("staff", TerminalLayout.ICON_STAFF, "Staff", "Indisponible",
                TerminalLayout.DIM, null, false, false));
        Window<String> window = TerminalLayout.build(screen);
        assertEquals(1, window.parts().stream().filter(p -> p instanceof Window.Button).count(), "seul le pied");
    }

    @Test
    void cardShowsSilhouetteWhenNoFaceAndSkipsPillWithoutClearance() {
        TerminalLayout.Screen screen = new TerminalLayout.Screen();
        screen.card.name = "Alex Martin";
        Window<String> window = TerminalLayout.build(screen);
        long skins = window.parts().stream()
                .filter(p -> p instanceof Window.Image && ((Window.Image) p).texture.startsWith("skins/")).count();
        assertEquals(0, skins);
        long pills = window.parts().stream().filter(p -> p instanceof Window.Image
                && ((Window.Image) p).v >= TerminalLayout.PILLS_V && p.width == 66).count();
        assertEquals(0, pills);
    }

    @Test
    void fontWidthMatchesTheGame() {
        assertEquals(0, FontWidth.width(""));
        assertEquals(24, FontWidth.width("Hello")); // H 6, e 6, l 3, l 3, o 6
        assertEquals(10, FontWidth.width("é!i")); // é 6, ! 2, i 2 (espacement compris)
        assertEquals(4, FontWidth.width("—")); // hors page ASCII : police unicode
    }

    @Test
    void fontWidthCountsBoldAndIgnoresColorCodes() {
        assertEquals(FontWidth.width("abc"), FontWidth.width("§aabc"));
        assertEquals(FontWidth.width("abc") + 3, FontWidth.width("§labc"));
        assertEquals(4, FontWidth.width(" "));
    }

    @Test
    void ellipsizeKeepsTextUnderTheLimit() {
        String cut = FontWidth.ellipsize("Département scientifique et recherche", 60);
        assertTrue(cut.endsWith("…"));
        assertTrue(FontWidth.width(cut) <= 60, cut);
        assertEquals("Court", FontWidth.ellipsize("Court", 60));
    }

    @Test
    void skinFaceUsesTheMojangTextureName() {
        String json = "{\"timestamp\":1,\"profileName\":\"Dellioss\",\"textures\":{\"SKIN\":{\"url\":"
                + "\"http://textures.minecraft.net/texture/3b60a1f6d562f52aaebbf1434f1de147933a3affe0e764fa49ea057536623cd3\","
                + "\"metadata\":{\"model\":\"slim\"}}}}";
        String property = Base64.getEncoder().encodeToString(json.getBytes(StandardCharsets.UTF_8));
        UUID uuid = UUID.randomUUID();
        assertEquals("skins/3b60a1f6d562f52aaebbf1434f1de147933a3affe0e764fa49ea057536623cd3",
                SkinFace.textureLocation(property, uuid));
        assertTrue(Arrays.asList("minecraft:textures/entity/steve.png", "minecraft:textures/entity/alex.png")
                .contains(SkinFace.textureLocation(null, uuid)));
        assertTrue(SkinFace.textureLocation("pas du base64 !", uuid).startsWith("minecraft:textures/entity/"));
    }
}
