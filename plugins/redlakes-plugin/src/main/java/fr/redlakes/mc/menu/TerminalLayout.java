package fr.redlakes.mc.menu;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Mise en page de la fenêtre du terminal (style menu GTA) : bandeau, carte
 * d'accès à gauche, liste d'actions à droite, pied de fenêtre. Les décors
 * sont dessinés une fois pour toutes dans trois planches (client-kit/,
 * générées par tools/terminal_textures.py — mêmes coordonnées qu'ici) ; le
 * plugin n'ajoute que les textes et l'état des boutons. Java pur : les
 * actions sont des clés que TerminalWindows relie au jeu.
 */
public final class TerminalLayout {

    public static final int WIDTH = 304;
    public static final int HEIGHT = 192;

    static final String LEFT = "redlakes:textures/gui/terminal_left.png";
    static final String RIGHT = "redlakes:textures/gui/terminal_right.png";
    static final String WIDGETS = "redlakes:textures/gui/terminal_widgets.png";

    // Planche des éléments (terminal_widgets.png), en unités de 1/256.
    static final int ROW_V = 0;               // ligne d'action 164×18, survol juste en dessous
    static final int COMPACT_V = 36;          // ligne compacte 164×16
    static final int COMPACT_SELECTED_V = 68; // ligne compacte du choix en cours
    static final int COMPACT_DISABLED_V = 100;
    static final int SMALL_U = 168;           // petit bouton 60×13 (Retour / Fermer)
    static final int ICONS_V = 120;           // icônes 16×16, 16 par rangée
    static final int PILLS_V = 156;           // pastilles d'habilitation 66×14, 3 par rangée
    static final int SILHOUETTE_U = 200;      // visage inconnu 32×32, en (200, 156)

    // Icônes (rang dans la planche).
    public static final int ICON_CARD = 0;
    public static final int ICON_REPORT = 1;
    public static final int ICON_OPERATION = 2;
    public static final int ICON_MISSIONS = 3;
    public static final int ICON_CHANNEL = 4;
    public static final int ICON_HELP = 5;
    public static final int ICON_SYNC = 6;
    public static final int ICON_STAFF = 7;
    public static final int ICON_BACK = 8;
    public static final int ICON_MESSAGE = 9;
    public static final int ICON_SHOW_CARD = 10;
    public static final int ICON_DOSSIER = 11;
    public static final int ICON_GLOBAL = 12;
    public static final int ICON_LOCAL = 13;
    public static final int ICON_FACTION = 14;
    public static final int ICON_DEPARTMENT = 15;
    public static final int ICON_TEAM = 16;
    public static final int ICON_OOC = 17;
    public static final int ICON_CLOSE = 18;
    public static final int ICON_LOCK = 19;

    // Couleurs des textes.
    public static final int WHITE = 0xF2F4F6;
    public static final int GRAY = 0x9AA3AD;
    public static final int DIM = 0x5E6770;
    public static final int RED = 0xE5484D;
    public static final int AQUA = 0x55FFFF;
    public static final int GREEN = 0x55FF55;
    public static final int YELLOW = 0xFFFF55;

    // Emplacements (pixels d'interface, origine en haut à gauche de la fenêtre).
    static final int CARD_X = 8;
    static final int PHOTO_X = 15;
    static final int PHOTO_Y = 53;
    static final int NAME_X = 54;
    static final int NAME_Y = 51;
    static final int NAME_W = 66;
    static final int PILL_Y = 74;
    static final int FIELD_X = 14;
    static final int FIELD_W = 106;
    static final int[] FIELD_VALUE_Y = {98, 117, 136, 155};
    static final int ROWS_X = 132;
    static final int ROWS_Y = 39;
    static final int ROW_W = 164;
    static final int ROW_H = 18;
    static final int ROW_STRIDE = 19;
    static final int COMPACT_H = 16;
    static final int MAX_ROWS = 7;
    static final int MAX_COMPACT_ROWS = 8;
    static final int SMALL_X = 236;
    static final int SMALL_Y = 177;
    static final int SMALL_W = 60;
    static final int SMALL_H = 13;

    /** La carte affichée à gauche. Champs vides → « — ». */
    public static final class Card {
        /** Null : identité non synchronisée. */
        public String name;
        public String grade;
        public String department;
        public String team;
        public String matricule;
        /** 1 à 5, 0 = pas d'habilitation sur la carte. */
        public int clearance;
        /** Texture du skin (voir SkinFace), null = silhouette. */
        public String face;
    }

    /** Une ligne de la liste d'actions. */
    public static final class Row {
        public final String action;
        public final int icon;
        public final String label;
        public final String value;
        public final int valueColor;
        public final List<String> hover;
        public final boolean enabled;
        public final boolean selected;

        public Row(String action, int icon, String label, String value, int valueColor, List<String> hover,
                   boolean enabled, boolean selected) {
            this.action = action;
            this.icon = icon;
            this.label = label;
            this.value = value;
            this.valueColor = valueColor;
            this.hover = hover != null ? hover : Collections.<String>emptyList();
            this.enabled = enabled;
            this.selected = selected;
        }

        public static Row of(String action, int icon, String label, String value, int valueColor, List<String> hover) {
            return new Row(action, icon, label, value, valueColor, hover, true, false);
        }
    }

    /** Ce qu'affiche une fenêtre du terminal. */
    public static final class Screen {
        public String subtitle = "";
        public String clock = "";
        public String status = "";
        public int statusColor = GRAY;
        public Card card = new Card();
        public List<Row> rows = new ArrayList<>();
        /** Lignes resserrées (jusqu'à 8) au lieu des lignes normales (jusqu'à 7). */
        public boolean compact;
        public String footerLabel = "Fermer";
        public String footerAction = "close";
    }

    private TerminalLayout() {
    }

    public static Window<String> build(Screen screen) {
        Window<String> window = new Window<>(WIDTH, HEIGHT);
        // Le décor fait 304 de large : deux moitiés, chacune sur sa planche (une planche fait 256 au plus).
        window.image(LEFT, 0, 0, WIDTH / 2, HEIGHT, 0, 0);
        window.image(RIGHT, WIDTH / 2, 0, WIDTH / 2, HEIGHT, 0, 0);

        header(window, screen);
        card(window, screen.card);
        rows(window, screen.rows, screen.compact);
        footer(window, screen);
        return window;
    }

    private static void header(Window<String> window, Screen screen) {
        window.text(FontWidth.ellipsize(screen.subtitle, 170), 34, 17, 172, 10, GRAY);
        rightText(window, screen.clock, 296, 5, WHITE);
        rightText(window, screen.status, 296, 17, screen.statusColor);
    }

    private static void card(Window<String> window, Card card) {
        if (card.face != null) {
            // Visage = carré (8,8)-(16,16) d'un skin 64×64, soit (32,32)-(64,64) en unités de 1/256 ; le calque
            // « chapeau » (40,8) par-dessus. 32×32 à l'écran : un pixel de skin = 4 pixels d'interface.
            window.image(card.face, PHOTO_X, PHOTO_Y, 32, 32, 32, 32);
            window.image(card.face, PHOTO_X, PHOTO_Y, 32, 32, 160, 32);
        } else {
            window.image(WIDGETS, PHOTO_X, PHOTO_Y, 32, 32, SILHOUETTE_U, PILLS_V);
        }

        if (card.name == null) {
            window.text("Identité non synchronisée", NAME_X, NAME_Y, NAME_W, 20, RED);
        } else {
            window.text(FontWidth.ellipsize("§l" + card.name, NAME_W * 2 - 8), NAME_X, NAME_Y, NAME_W, 20, WHITE);
        }
        if (card.clearance >= 1 && card.clearance <= 5) {
            int index = card.clearance - 1;
            window.image(WIDGETS, NAME_X, PILL_Y, 66, 14, (index % 3) * 66, PILLS_V + (index / 3) * 14);
        }

        String[] values = {card.grade, card.department, card.team, card.matricule};
        for (int i = 0; i < values.length; i++) {
            String value = values[i] == null || values[i].trim().isEmpty() ? "—" : values[i];
            window.text(FontWidth.ellipsize(value, FIELD_W), FIELD_X, FIELD_VALUE_Y[i], FIELD_W, 10,
                    values[i] == null ? DIM : WHITE);
        }
    }

    private static void rows(Window<String> window, List<Row> rows, boolean compact) {
        int max = compact ? MAX_COMPACT_ROWS : MAX_ROWS;
        int height = compact ? COMPACT_H : ROW_H;
        int stride = compact ? COMPACT_H : ROW_STRIDE;
        for (int i = 0; i < Math.min(max, rows.size()); i++) {
            Row row = rows.get(i);
            int y = ROWS_Y + i * stride;
            int iconTop = y + (height - 16) / 2;
            if (!row.enabled) {
                window.image(WIDGETS, ROWS_X, y, ROW_W, height, 0, compact ? COMPACT_DISABLED_V : ROW_V);
                window.image(WIDGETS, ROWS_X + 5, iconTop, 16, 16, iconU(ICON_LOCK), iconV(ICON_LOCK));
            } else {
                int v = !compact ? ROW_V : row.selected ? COMPACT_SELECTED_V : COMPACT_V;
                window.button(WIDGETS, ROWS_X, y, ROW_W, height, 0, v, row.hover, row.action);
                window.image(WIDGETS, ROWS_X + 5, iconTop, 16, 16, iconU(row.icon), iconV(row.icon));
            }
            // Haut des lettres : la police fait 7 pixels de haut, centrée dans la ligne.
            int textY = y + (height - 7) / 2;
            int valueWidth = row.value == null || row.value.isEmpty() ? 0 : FontWidth.width(row.value) + 6;
            int labelWidth = ROW_W - 25 - 14 - valueWidth;
            window.text(FontWidth.ellipsize(row.label, labelWidth), ROWS_X + 25, textY, labelWidth + 2, 10,
                    row.enabled ? WHITE : DIM);
            if (valueWidth > 0) {
                rightText(window, row.value, ROWS_X + ROW_W - 14, textY, row.enabled ? row.valueColor : DIM);
            }
        }
    }

    private static void footer(Window<String> window, Screen screen) {
        window.button(WIDGETS, SMALL_X, SMALL_Y, SMALL_W, SMALL_H, SMALL_U, 0,
                Collections.<String>emptyList(), screen.footerAction);
        int width = FontWidth.width(screen.footerLabel);
        window.text(screen.footerLabel, SMALL_X + (SMALL_W - width) / 2, SMALL_Y + (SMALL_H - 7) / 2, width + 2, 10, WHITE);
    }

    /**
     * Texte aligné à droite sur la colonne right (le client n'aligne qu'à gauche).
     * Boîte de 10 de haut : le client y centre une ligne, ses lettres commencent donc en y.
     */
    private static void rightText(Window<String> window, String text, int right, int y, int color) {
        if (text == null || text.isEmpty()) {
            return;
        }
        int width = FontWidth.width(text);
        window.text(text, right - width, y, width + 2, 10, color);
    }

    static int iconU(int icon) {
        return (icon % 16) * 16;
    }

    static int iconV(int icon) {
        return ICONS_V + (icon / 16) * 16;
    }
}
