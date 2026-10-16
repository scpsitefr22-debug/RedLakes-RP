package fr.redlakes.mc.menu;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Description d'une fenêtre Custom NPCs : images, boutons et textes, dans
 * l'ordre où le client les dessine. Le client range les éléments dans une
 * HashMap par identifiant : en les numérotant 0, 1, 2… dans l'ordre d'ajout,
 * le dernier ajouté est dessiné par-dessus. Coordonnées en pixels d'interface,
 * textures lues comme des planches de 256×256 (quelle que soit leur taille
 * réelle). Java pur : A est le type d'action d'un bouton.
 */
public final class Window<A> {

    public abstract static class Part {
        public final int x;
        public final int y;
        public final int width;
        public final int height;

        Part(int x, int y, int width, int height) {
            this.x = x;
            this.y = y;
            this.width = width;
            this.height = height;
        }
    }

    /** Morceau de planche (u, v, largeur, hauteur) dessiné tel quel en (x, y). */
    public static final class Image extends Part {
        public final String texture;
        public final int u;
        public final int v;

        Image(String texture, int x, int y, int width, int height, int u, int v) {
            super(x, y, width, height);
            this.texture = texture;
            this.u = u;
            this.v = v;
        }
    }

    /** Bouton dessiné avec la planche : état normal en (u, v), survolé juste en dessous (u, v + hauteur). */
    public static final class Button<A> extends Part {
        public final String texture;
        public final int u;
        public final int v;
        public final List<String> hover;
        public final A action;

        Button(String texture, int x, int y, int width, int height, int u, int v, List<String> hover, A action) {
            super(x, y, width, height);
            this.texture = texture;
            this.u = u;
            this.v = v;
            this.hover = hover;
            this.action = action;
        }
    }

    /** Texte dans la police du jeu, aligné à gauche, centré verticalement dans sa boîte, renvoyé à la ligne si trop long. */
    public static final class Text extends Part {
        public final String text;
        public final int color;

        Text(String text, int x, int y, int width, int height, int color) {
            super(x, y, width, height);
            this.text = text;
            this.color = color;
        }
    }

    public final int width;
    public final int height;
    private final List<Part> parts = new ArrayList<>();

    public Window(int width, int height) {
        this.width = width;
        this.height = height;
    }

    public Window<A> image(String texture, int x, int y, int width, int height, int u, int v) {
        parts.add(new Image(texture, x, y, width, height, u, v));
        return this;
    }

    public Window<A> button(String texture, int x, int y, int width, int height, int u, int v, List<String> hover, A action) {
        parts.add(new Button<>(texture, x, y, width, height, u, v, hover, action));
        return this;
    }

    public Window<A> text(String text, int x, int y, int width, int height, int color) {
        parts.add(new Text(text, x, y, width, height, color));
        return this;
    }

    /** Éléments dans l'ordre de dessin ; l'identifiant de chacun est sa position dans la liste. */
    public List<Part> parts() {
        return Collections.unmodifiableList(parts);
    }

    /** Action du bouton portant cet identifiant, ou null. */
    @SuppressWarnings("unchecked")
    public A actionOf(int id) {
        if (id < 0 || id >= parts.size() || !(parts.get(id) instanceof Button)) {
            return null;
        }
        return ((Button<A>) parts.get(id)).action;
    }
}
