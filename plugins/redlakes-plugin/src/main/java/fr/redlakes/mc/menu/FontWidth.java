package fr.redlakes.mc.menu;

/**
 * Largeur en pixels d'un texte dans la police de Minecraft 1.12.2, pour
 * aligner à droite et couper proprement les textes des fenêtres (le client
 * ne sait pas le faire pour nous). Tables relevées dans le jeu : ascii.png
 * (FontRenderer.readFontTexture) et glyph_sizes.bin pour les quelques
 * caractères hors de la page ASCII qu'on utilise. Java pur, testable.
 */
public final class FontWidth {

    /** Ordre des caractères dans ascii.png (FontRenderer 1.12.2). */
    private static final String GLYPHS =
            "ÀÁÂÈÊËÍÓÔÕÚßãõğİıŒœŞşŴŵžȇ\u0000\u0000\u0000\u0000\u0000\u0000\u0000" +
            " !\"#$%&'()*+,-./0123456789:;<=>?" +
            "@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_" +
            "`abcdefghijklmnopqrstuvwxyz{|}~\u0000" +
            "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒ" +
            "áíóúñÑªº¿®¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐" +
            "└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀" +
            "αβΓπΣσμτΦΘΩδ∞∅∈∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u0000";

    private static final byte[] WIDTHS = {
            6, 6, 6, 6, 6, 6, 4, 6, 6, 6, 6, 6, 6, 6, 6, 4,
            4, 6, 7, 6, 6, 6, 6, 6, 6, 1, 1, 1, 1, 1, 1, 1,
            1, 2, 5, 6, 6, 6, 6, 3, 5, 5, 5, 6, 2, 6, 2, 6,
            6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 2, 2, 5, 6, 5, 6,
            7, 6, 6, 6, 6, 6, 6, 6, 6, 4, 6, 6, 6, 6, 6, 6,
            6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 4, 6, 4, 6, 6,
            3, 6, 6, 6, 6, 6, 5, 6, 6, 2, 6, 5, 3, 6, 6, 6,
            6, 6, 6, 6, 4, 6, 6, 6, 6, 6, 6, 5, 2, 5, 7, 6,
            6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 4, 6, 3, 6, 6,
            6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 4, 6,
            6, 3, 6, 6, 6, 6, 6, 6, 6, 7, 6, 6, 6, 2, 6, 6,
            8, 9, 9, 6, 6, 6, 8, 8, 6, 8, 8, 8, 8, 8, 6, 6,
            9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9,
            9, 9, 9, 9, 9, 9, 9, 9, 9, 6, 9, 9, 9, 5, 9, 9,
            8, 7, 7, 8, 7, 8, 8, 8, 7, 8, 8, 7, 9, 9, 6, 7,
            7, 7, 7, 7, 9, 6, 7, 8, 7, 6, 6, 9, 7, 6, 7, 1,
    };

    /** Largeur supposée d'un caractère absent des tables (police unicode du jeu). */
    private static final int UNKNOWN = 6;

    private FontWidth() {
    }

    static int charWidth(char c) {
        if (c == '§') {
            return -1;
        }
        if (c == ' ') {
            return 4;
        }
        int index = GLYPHS.indexOf(c);
        if (c > 0 && index >= 0) {
            return WIDTHS[index];
        }
        switch (c) {
            case '—': return 4; // —
            case '…': return 4; // …
            case '•': return 3; // •
            case '●': return 4; // ●
            case '›': return 2; // ›
            case '‹': return 2; // ‹
            case '→': return 4; // →
            case '←': return 4; // ←
            default: return UNKNOWN;
        }
    }

    /** Miroir de FontRenderer.getStringWidth : codes § ignorés, +1 par caractère en gras (§l jusqu'à §r). */
    public static int width(String text) {
        if (text == null) {
            return 0;
        }
        int total = 0;
        boolean bold = false;
        for (int i = 0; i < text.length(); i++) {
            int w = charWidth(text.charAt(i));
            if (w < 0 && i < text.length() - 1) {
                char code = Character.toLowerCase(text.charAt(++i));
                if (code == 'l') {
                    bold = true;
                } else if (code == 'r') {
                    bold = false;
                }
                w = 0;
            }
            total += w;
            if (bold && w > 0) {
                total++;
            }
        }
        return total;
    }

    /** Coupe le texte pour qu'il tienne dans maxWidth pixels, avec « … » s'il a fallu couper. */
    public static String ellipsize(String text, int maxWidth) {
        if (text == null || width(text) <= maxWidth) {
            return text == null ? "" : text;
        }
        String ellipsis = "…";
        int budget = maxWidth - width(ellipsis) - (text.contains("§l") ? 1 : 0);
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '§' && i < text.length() - 1) {
                out.append(c).append(text.charAt(++i));
                continue;
            }
            out.append(c);
            if (width(out.toString()) > budget) {
                out.setLength(out.length() - 1);
                break;
            }
        }
        return out.toString().replaceAll("\\s+$", "") + ellipsis;
    }
}
