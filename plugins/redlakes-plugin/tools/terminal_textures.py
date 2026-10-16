"""Planches de la fenêtre du terminal (TerminalLayout.java) pour le kit client.

Sortie : <kit>/customnpcs/assets/redlakes/textures/gui/terminal_{left,right,widgets}.png
Custom NPCs charge tout seul le dossier customnpcs/ du jeu comme pack de
ressources : ces images y deviennent « redlakes:textures/gui/... ».

Le jeu lit une planche comme un carré de 256 unités, quelle que soit sa taille :
on dessine à 4 pixels par unité (1024×1024), soit un pixel d'image par pixel
d'écran avec l'échelle d'interface automatique en 1920×1080. Pas de demi-
transparence : le jeu dessine ces images sans mélange, un pixel est plein ou vide.

Couleurs du site (apps/web/src/app/globals.css), police Bahnschrift (Windows),
proche de la Barlow Condensed du site. Coordonnées = celles de TerminalLayout.

Usage : python terminal_textures.py <dossier du kit client>
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFont

S = 4  # pixels d'image par unité
FONT_FILE = "C:/Windows/Fonts/bahnschrift.ttf"

BACKGROUND = (7, 9, 12)
SURFACE = (12, 16, 22)
RAISED = (18, 24, 33)
CLASSIFIED = (16, 20, 26)
LINE = (35, 43, 54)
LINE_STRONG = (58, 70, 86)
FOREGROUND = (230, 234, 240)
METAL_LIGHT = (122, 134, 149)
GRAY_600 = (112, 123, 137)
RED = (165, 29, 24)
RED_DARK = (94, 15, 12)
RED_GLOW = (229, 57, 47)
HAZARD = (240, 166, 64)
GREEN = (74, 222, 128)

# Pastilles d'habilitation : mêmes teintes que les couleurs du chat (Cards.java).
CLEARANCE = {1: (143, 154, 167), 2: (63, 182, 201), 3: (232, 197, 71), 4: (229, 57, 47), 5: (240, 166, 64)}


def font(size_units, style="SemiBold Condensed"):
    return font_px(int(size_units * S), style)


def font_px(size, style="SemiBold Condensed"):
    f = ImageFont.truetype(FONT_FILE, size)
    f.set_variation_by_name(style)
    return f


def box(draw, x0, y0, x1, y1, fill=None, outline=None, width=1):
    """Rectangle en unités ; bords exclusifs à droite et en bas."""
    if fill:
        draw.rectangle([int(x0 * S), int(y0 * S), int(x1 * S) - 1, int(y1 * S) - 1], fill=fill)
    if outline:
        for rect in ((x0, y0, x1, y0 + width), (x0, y1 - width, x1, y1),
                     (x0, y0, x0 + width, y1), (x1 - width, y0, x1, y1)):
            draw.rectangle([int(rect[0] * S), int(rect[1] * S), int(rect[2] * S) - 1, int(rect[3] * S) - 1],
                           fill=outline)


def label(draw, x, y, text, size, color, style="SemiBold Condensed", spacing=0.0, anchor="la"):
    """Texte à la position (x, y) en unités ; spacing = espace entre lettres, en unités."""
    f = font(size, style)
    if spacing == 0:
        draw.text((x * S, y * S), text, font=f, fill=color, anchor=anchor)
        return draw.textlength(text, font=f) / S
    cx = x * S
    if anchor[0] == "r":
        total = sum(draw.textlength(c, font=f) for c in text) + spacing * S * (len(text) - 1)
        cx -= total
    for c in text:
        draw.text((cx, y * S), c, font=f, fill=color, anchor="l" + anchor[1])
        cx += draw.textlength(c, font=f) + spacing * S
    return (cx - x * S) / S


def binary_alpha(img, threshold=128):
    """Le jeu dessine sans mélange : chaque pixel est plein ou vide."""
    r, g, b, a = img.split()
    a = a.point(lambda v: 255 if v >= threshold else 0)
    return Image.merge("RGBA", (r, g, b, a))


def chamfer(img, x0, y0, x1, y1, size, corners):
    """Coins coupés à 45° (pixels transparents) ; corners parmi tl, tr, bl, br."""
    d = ImageDraw.Draw(img)
    s = size * S
    X0, Y0, X1, Y1 = x0 * S, y0 * S, x1 * S - 1, y1 * S - 1
    clear = (0, 0, 0, 0)
    if "tl" in corners:
        d.polygon([(X0, Y0), (X0 + s, Y0), (X0, Y0 + s)], fill=clear)
    if "tr" in corners:
        d.polygon([(X1, Y0), (X1 - s, Y0), (X1, Y0 + s)], fill=clear)
    if "bl" in corners:
        d.polygon([(X0, Y1), (X0 + s, Y1), (X0, Y1 - s)], fill=clear)
    if "br" in corners:
        d.polygon([(X1, Y1), (X1 - s, Y1), (X1, Y1 - s)], fill=clear)


def chamfer_line(draw, x0, y0, x1, y1, size, corners, color):
    """Trait de 1 unité le long des coins coupés."""
    s = size
    pts = {"tl": ((x0, y0 + s), (x0 + s, y0)), "tr": ((x1 - s, y0), (x1, y0 + s)),
           "bl": ((x0, y1 - s), (x0 + s, y1)), "br": ((x1 - s, y1), (x1, y1 - s))}
    for c in corners:
        (ax, ay), (bx, by) = pts[c]
        draw.line([(ax * S, ay * S), (bx * S, by * S)], fill=color, width=S)


def corner_brackets(draw, x0, y0, x1, y1, length, color, inset=0):
    """Coins de viseur rouges du site (.hologram-border)."""
    x0, y0, x1, y1 = x0 + inset, y0 + inset, x1 - inset, y1 - inset
    for (cx, cy, dx, dy) in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
        hx = (cx, cx + dx * length) if dx > 0 else (cx + dx * length, cx)
        hy = (cy, cy + 1) if dy > 0 else (cy - 1, cy)
        box(draw, hx[0], hy[0], hx[1], hy[1], fill=color)
        vx = (cx, cx + 1) if dx > 0 else (cx - 1, cx)
        vy = (cy, cy + dy * length) if dy > 0 else (cy + dy * length, cy)
        box(draw, vx[0], vy[0], vx[1], vy[1], fill=color)


def hazard_band(img, x0, y0, x1, y1, a, b, period=6):
    """Bande de danger en diagonale (couleurs a et b)."""
    d = ImageDraw.Draw(img)
    for px in range(x0 * S, x1 * S):
        for py in range(y0 * S, y1 * S):
            k = ((px + py) // (period * S // 2)) % 2
            d.point((px, py), fill=a if k == 0 else b)


def key_cap(draw, x, y, text, size=4.2):
    """Touche de clavier dessinée (pied de fenêtre)."""
    f = font(size, "Bold Condensed")
    w = draw.textlength(text, font=f) / S
    box(draw, x, y, x + w + 5, y + 9, fill=RAISED, outline=LINE_STRONG)
    box(draw, x + 1, y + 8, x + w + 4, y + 9, fill=LINE)
    draw.text(((x + 2.5) * S, (y + 4.2) * S), text, font=f, fill=FOREGROUND, anchor="lm")
    return w + 5


# ── Fond de la fenêtre (304 × 192) ─────────────────────────────────────────

def window_art():
    W, H = 304, 192
    img = Image.new("RGBA", (W * S, H * S), SURFACE + (255,))
    d = ImageDraw.Draw(img)

    # Fond : léger dégradé vertical et trame de points très discrète.
    for y in range(H * S):
        t = y / (H * S)
        c = tuple(int(SURFACE[i] * (1 - t) + BACKGROUND[i] * t) for i in range(3))
        d.line([(0, y), (W * S, y)], fill=c)
    for gx in range(4, W, 8):
        for gy in range(36, 172, 8):
            box(d, gx, gy, gx + 1, gy + 1, fill=(17, 22, 29))

    # Bandeau.
    box(d, 0, 0, W, 29, fill=CLASSIFIED)
    for x in range(0, W * S, 2 * S):
        d.line([(x, 0), (x + 29 * S, 29 * S)], fill=(18, 23, 30), width=S // 2)
    hazard_band(img, 0, 29, W, 31, RED, BACKGROUND, period=6)
    box(d, 0, 31, W, 32, fill=LINE)

    # Emblème : hexagone rouge, « 12 » au centre.
    cx, cy, r = 19 * S, 15 * S, 11 * S
    hexagon = [(cx + r * math.cos(math.radians(60 * k - 90)), cy + r * math.sin(math.radians(60 * k - 90)))
               for k in range(6)]
    d.polygon(hexagon, fill=RED_DARK)
    d.line(hexagon + [hexagon[0]], fill=RED_GLOW, width=int(1.25 * S), joint="curve")
    inner = [(cx + (r - 3 * S) * math.cos(math.radians(60 * k - 90)),
              cy + (r - 3 * S) * math.sin(math.radians(60 * k - 90))) for k in range(6)]
    d.line(inner + [inner[0]], fill=RED, width=S // 2)
    d.text((cx, cy + S // 2), "12", font=font(9.5, "Bold Condensed"), fill=FOREGROUND, anchor="mm")

    # Titre.
    label(d, 35, 1.6, "FONDATION SCP", 13, FOREGROUND, "Bold Condensed", spacing=0.6)
    # Séparateur avant l'heure.
    box(d, 236, 6, 237, 24, fill=LINE_STRONG)

    # Carte d'accès (8..124 × 36..172), coin haut droit coupé.
    card = Image.new("RGBA", img.size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    box(cd, 8, 36, 124, 172, fill=RAISED, outline=LINE)
    box(cd, 8, 36, 124, 47, fill=RED)
    hazard_band(card, 104, 36, 124, 47, RED, RED_DARK, period=4)
    chamfer(card, 8, 36, 124, 172, 6, ["tr"])
    chamfer_line(cd, 8, 36, 124, 172, 6, ["tr"], LINE)
    img.alpha_composite(card)
    label(d, 13, 41.6, "CARTE D'ACCÈS", 6.2, FOREGROUND, "Bold Condensed", spacing=0.35, anchor="lm")
    label(d, 99, 41.6, "SITE-12", 5.2, (255, 214, 208), "SemiBold Condensed", spacing=0.3, anchor="rm")

    # Cadre photo (le visage du skin, 32×32, est posé en (15, 53) par le plugin).
    box(d, 13, 51, 51, 89, fill=BACKGROUND, outline=LINE_STRONG)
    corner_brackets(d, 12, 50, 52, 90, 5, RED_GLOW)

    # Séparateur et intitulés des champs (valeurs écrites par le plugin en 98, 117, 136, 155).
    box(d, 13, 91, 119, 92, fill=LINE)
    for y, text in ((93, "GRADE"), (112, "DÉPARTEMENT"), (131, "ÉQUIPE"), (150, "MATRICULE")):
        label(d, 14, y, text, 4.4, METAL_LIGHT, "SemiBold Condensed", spacing=0.45)
    # Code-barres décoratif à droite du matricule.
    rnd = random.Random(12)
    x = 88.0
    while x < 118:
        w = rnd.choice((0.5, 0.5, 1.0, 1.5))
        box(d, x, 152, x + w, 165, fill=METAL_LIGHT if w >= 1 else GRAY_600)
        x += w + rnd.choice((0.5, 1.0))

    # Colonne des actions : rail vertical discret.
    box(d, 128, 39, 129, 171, fill=LINE)

    # Pied de fenêtre.
    box(d, 0, 174, W, 175, fill=LINE)
    x = 10
    x += key_cap(d, x, 178, "MAJ")
    label(d, x + 2, 182.6, "+", 5, METAL_LIGHT, anchor="lm")
    x += 6
    x += key_cap(d, x, 178, "F")
    x += label(d, x + 3, 182.6, "TERMINAL", 4.6, METAL_LIGHT, spacing=0.4, anchor="lm") + 10
    x += key_cap(d, x, 178, "ÉCHAP")
    label(d, x + 3, 182.6, "FERMER", 4.6, METAL_LIGHT, spacing=0.4, anchor="lm")
    label(d, 228, 182.6, "REDLAKES · CORE", 4.4, LINE_STRONG, spacing=0.35, anchor="rm")

    # Cadre extérieur, coins coupés et coins de viseur.
    box(d, 0, 0, W, H, outline=LINE_STRONG)
    chamfer(img, 0, 0, W, H, 4, ["tl", "tr", "bl", "br"])
    chamfer_line(d, 0, 0, W, H, 4, ["tl", "tr", "bl", "br"], LINE_STRONG)
    corner_brackets(d, 0, 0, W, H, 12, RED_GLOW, inset=2)
    return binary_alpha(img)


# ── Icônes (16 × 16, glyphes clairs sur fond transparent) ──────────────────

ICON_PX = 256  # dessin à 16 px/unité, réduit à 4 px/unité


def icon_canvas():
    img = Image.new("RGBA", (ICON_PX, ICON_PX), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def u(v):
    return int(v * 16)


def finish_icon(img):
    return binary_alpha(img.resize((16 * S, 16 * S), Image.LANCZOS), 110)


def draw_icon(index):
    img, d = icon_canvas()
    c = FOREGROUND
    lw = u(1.5)
    if index == 0:  # carte
        d.rounded_rectangle([u(1.5), u(3.5), u(14.5), u(12.5)], radius=u(1.5), outline=c, width=lw)
        d.rectangle([u(3.5), u(6), u(7), u(10)], fill=c)
        d.rectangle([u(8.5), u(6.5), u(12.5), u(7.5)], fill=c)
        d.rectangle([u(8.5), u(9), u(11.5), u(10)], fill=c)
    elif index == 1:  # rapport : feuille + crayon
        d.polygon([(u(3), u(1.5)), (u(10), u(1.5)), (u(13), u(4.5)), (u(13), u(14.5)), (u(3), u(14.5))], outline=c, width=lw)
        for y in (6, 8.5, 11):
            d.rectangle([u(5.5), u(y), u(10.5), u(y + 1)], fill=c)
    elif index == 2:  # opération : viseur
        d.ellipse([u(2.5), u(2.5), u(13.5), u(13.5)], outline=c, width=lw)
        d.ellipse([u(6.5), u(6.5), u(9.5), u(9.5)], fill=c)
        for (x0, y0, x1, y1) in ((7.25, 0.5, 8.75, 5), (7.25, 11, 8.75, 15.5), (0.5, 7.25, 5, 8.75), (11, 7.25, 15.5, 8.75)):
            d.rectangle([u(x0), u(y0), u(x1), u(y1)], fill=c)
    elif index == 3:  # missions : presse-papiers coché
        d.rounded_rectangle([u(2.5), u(2.5), u(13.5), u(15)], radius=u(1), outline=c, width=lw)
        d.rectangle([u(5.5), u(1), u(10.5), u(4)], fill=c)
        d.line([(u(5), u(9)), (u(7.3), u(11.5)), (u(11.5), u(6.5))], fill=c, width=u(1.7), joint="curve")
    elif index == 4:  # canal : radio
        d.rounded_rectangle([u(4), u(5), u(12), u(15)], radius=u(1), outline=c, width=lw)
        d.rectangle([u(9.5), u(0.5), u(11), u(5)], fill=c)
        for y in (7.5, 9.5, 11.5):
            d.rectangle([u(6), u(y), u(10), u(y + 0.9)], fill=c)
    elif index == 5:  # aide
        d.ellipse([u(1.5), u(1.5), u(14.5), u(14.5)], outline=c, width=lw)
        d.text((u(8), u(8.3)), "?", font=font_px(u(10.5), "Bold"), fill=c, anchor="mm")
    elif index == 6:  # resynchroniser : flèches circulaires
        d.arc([u(2.5), u(2.5), u(13.5), u(13.5)], 200, 340, fill=c, width=lw)
        d.arc([u(2.5), u(2.5), u(13.5), u(13.5)], 20, 160, fill=c, width=lw)
        d.polygon([(u(13.8), u(3.2)), (u(14.2), u(7.6)), (u(10), u(6.3))], fill=c)
        d.polygon([(u(2.2), u(12.8)), (u(1.8), u(8.4)), (u(6), u(9.7))], fill=c)
    elif index == 7:  # staff : bouclier
        shield = [(u(8), u(1)), (u(14), u(3.5)), (u(13.2), u(9.5)), (u(8), u(15)), (u(2.8), u(9.5)), (u(2), u(3.5))]
        d.polygon(shield, outline=c, width=lw)
        d.rectangle([u(7.25), u(4.5), u(8.75), u(11.5)], fill=c)
        d.rectangle([u(4.5), u(6.5), u(11.5), u(8)], fill=c)
    elif index == 8:  # retour
        d.line([(u(13), u(8)), (u(3.5), u(8))], fill=c, width=u(1.8))
        d.line([(u(7.5), u(3.5)), (u(3), u(8)), (u(7.5), u(12.5))], fill=c, width=u(1.8), joint="curve")
    elif index == 9:  # message privé : bulle
        d.rounded_rectangle([u(1.5), u(2.5), u(14.5), u(11.5)], radius=u(2), outline=c, width=lw)
        d.polygon([(u(4), u(10.5)), (u(8), u(10.5)), (u(4), u(14.5))], fill=c)
        for x in (5, 8, 11):
            d.ellipse([u(x - 0.9), u(6.1), u(x + 0.9), u(7.9)], fill=c)
    elif index == 10:  # montrer sa carte : carte + main tendue (flèche)
        d.rounded_rectangle([u(1), u(2), u(11), u(9.5)], radius=u(1), outline=c, width=lw)
        d.rectangle([u(2.8), u(4.2), u(5.6), u(7.4)], fill=c)
        d.line([(u(6), u(13)), (u(14.5), u(13))], fill=c, width=u(1.6))
        d.line([(u(11.5), u(10.3)), (u(14.5), u(13)), (u(11.5), u(15.7))], fill=c, width=u(1.6), joint="curve")
    elif index == 11:  # dossier
        d.polygon([(u(1.5), u(3)), (u(6.5), u(3)), (u(8), u(4.8)), (u(14.5), u(4.8)), (u(14.5), u(13.5)), (u(1.5), u(13.5))],
                  outline=c, width=lw)
        d.rectangle([u(1.5), u(6.5), u(14.5), u(7.8)], fill=c)
    elif index == 12:  # global : antenne qui émet
        d.rectangle([u(7.25), u(6), u(8.75), u(15)], fill=c)
        d.polygon([(u(8), u(9)), (u(4.5), u(15)), (u(11.5), u(15))], outline=c, width=u(1.2))
        for k, rr in enumerate((3.2, 5.8)):
            d.arc([u(8 - rr), u(5 - rr), u(8 + rr), u(5 + rr)], 200, 340, fill=c, width=u(1.3))
        d.ellipse([u(6.6), u(3.6), u(9.4), u(6.4)], fill=c)
    elif index == 13:  # local : personne + ondes proches
        d.ellipse([u(2.5), u(2.5), u(7.5), u(7.5)], fill=c)
        d.pieslice([u(0.5), u(8.5), u(9.5), u(17.5)], 180, 360, fill=c)
        d.arc([u(8), u(4), u(13), u(11)], 300, 60, fill=c, width=u(1.3))
        d.arc([u(9), u(1.5), u(16), u(13.5)], 300, 60, fill=c, width=u(1.3))
    elif index == 14:  # faction : drapeau
        d.rectangle([u(2.5), u(1), u(4), u(15)], fill=c)
        d.polygon([(u(4), u(2)), (u(14), u(2)), (u(11.5), u(5.5)), (u(14), u(9)), (u(4), u(9))], fill=c)
    elif index == 15:  # département : bâtiment
        d.rectangle([u(2.5), u(4), u(13.5), u(15)], outline=c, width=lw)
        d.polygon([(u(1.5), u(4.5)), (u(8), u(1)), (u(14.5), u(4.5))], fill=c)
        for x in (5, 9.5):
            for y in (7, 10.5):
                d.rectangle([u(x), u(y), u(x + 1.6), u(y + 1.8)], fill=c)
    elif index == 16:  # équipe : trois personnes
        for x, y, rr in ((8, 4.5, 2.5), (3.6, 6.5, 1.9), (12.4, 6.5, 1.9)):
            d.ellipse([u(x - rr), u(y - rr), u(x + rr), u(y + rr)], fill=c)
        d.pieslice([u(3.5), u(8.5), u(12.5), u(17.5)], 180, 360, fill=c)
        d.pieslice([u(0), u(9.5), u(7), u(16.5)], 180, 360, fill=c)
        d.pieslice([u(9), u(9.5), u(16), u(16.5)], 180, 360, fill=c)
    elif index == 17:  # hors RP : parenthèses
        d.text((u(8), u(7.6)), "( )", font=font_px(u(12), "Bold"), fill=c, anchor="mm")
    elif index == 18:  # fermer
        d.line([(u(3.5), u(3.5)), (u(12.5), u(12.5))], fill=c, width=u(1.8))
        d.line([(u(12.5), u(3.5)), (u(3.5), u(12.5))], fill=c, width=u(1.8))
    elif index == 19:  # cadenas
        d.rounded_rectangle([u(3), u(7), u(13), u(15)], radius=u(1), fill=(122, 134, 149))
        d.arc([u(5), u(2), u(11), u(10)], 180, 360, fill=(122, 134, 149), width=u(1.6))
        d.rectangle([u(5), u(5.5), u(6.6), u(7.5)], fill=(122, 134, 149))
        d.rectangle([u(9.4), u(5.5), u(11), u(7.5)], fill=(122, 134, 149))
        d.ellipse([u(7.1), u(9.5), u(8.9), u(11.3)], fill=BACKGROUND)
    return finish_icon(img)


# ── Planche des éléments ───────────────────────────────────────────────────

def chevron(draw, x, y, h, color):
    mid = y + h / 2
    draw.line([((x) * S, (mid - 2.5) * S), ((x + 2.5) * S, mid * S), (x * S, (mid + 2.5) * S)],
              fill=color, width=S, joint="curve")


def row_sprite(draw, y, h, state):
    """Ligne d'action de 164 de large : normal, survol, choix en cours, indisponible."""
    w = 164
    if state == "normal":
        box(draw, 0, y, w, y + h, fill=RAISED)
        box(draw, 0, y, 2, y + h, fill=LINE_STRONG)
        box(draw, 0, y + h - 1, w, y + h, fill=SURFACE)
        chevron(draw, w - 9, y, h - 1, GRAY_600)
    elif state == "hover":
        for x in range(w * S):
            t = x / (w * S)
            col = tuple(int(RED_DARK[i] * (1 - t) + (30, 14, 16)[i] * t) for i in range(3))
            draw.line([(x, y * S), (x, (y + h) * S - 1)], fill=col)
        box(draw, 0, y, 2, y + h, fill=RED_GLOW)
        box(draw, 2, y, w, y + 1, fill=RED)
        box(draw, 2, y + h - 1, w, y + h, fill=RED)
        chevron(draw, w - 9, y, h - 1, FOREGROUND)
    elif state in ("selected", "selected_hover"):
        base = (14, 36, 26) if state == "selected" else (18, 52, 36)
        box(draw, 0, y, w, y + h, fill=base)
        box(draw, 0, y, 2, y + h, fill=GREEN)
        box(draw, 0, y + h - 1, w, y + h, fill=SURFACE)
        chevron(draw, w - 9, y, h - 1, GREEN)
    elif state == "disabled":
        box(draw, 0, y, w, y + h, fill=(13, 17, 22))
        box(draw, 0, y, 2, y + h, fill=LINE)
        for x in range(-h, w - h, 4):
            draw.line([((x) * S, (y + h) * S - 1), ((x + h) * S, y * S)], fill=(17, 22, 28), width=S)
        box(draw, 0, y, 2, y + h, fill=LINE)
        # Les hachures débordent à gauche : on efface ce qui sort de la ligne.
        draw.rectangle([w * S, y * S, (w + h) * S, (y + h) * S - 1], fill=(0, 0, 0, 0))
        box(draw, 0, y + h - 1, w, y + h, fill=SURFACE)


def small_button(draw, x, y, hover):
    w, h = 60, 13
    box(draw, x, y, x + w, y + h, fill=RED if hover else RAISED, outline=RED_GLOW if hover else LINE_STRONG)
    if not hover:
        box(draw, x + 1, y + h - 2, x + w - 1, y + h - 1, fill=LINE)


def pill(img, x, y, level):
    w, h = 66, 14
    d = ImageDraw.Draw(img)
    color = CLEARANCE[level]
    box(d, x, y, x + w, y + h, fill=BACKGROUND, outline=color)
    box(d, x, y, x + 37, y + h, fill=color)
    dark = BACKGROUND if level != 4 else FOREGROUND
    label(d, x + 3.5, y + 7.3, "NIVEAU %d" % level, 6.6, dark, "Bold Condensed", spacing=0.35, anchor="lm")
    for k in range(5):
        sx = x + 40.5 + k * 4.8
        box(d, sx, y + 3.5, sx + 3.4, y + h - 3.5, fill=color if k < level else LINE_STRONG)


def silhouette(img, x, y):
    d = ImageDraw.Draw(img)
    box(d, x, y, x + 32, y + 32, fill=BACKGROUND)
    big = Image.new("RGBA", (32 * 16, 32 * 16), (0, 0, 0, 0))
    bd = ImageDraw.Draw(big)
    bd.ellipse([u(10), u(5), u(22), u(17)], fill=LINE_STRONG)
    bd.pieslice([u(4), u(18), u(28), u(42)], 180, 360, fill=LINE_STRONG)
    bd.text((u(16), u(11.5)), "?", font=font_px(u(9), "Bold"), fill=BACKGROUND, anchor="mm")
    img.alpha_composite(binary_alpha(big.resize((32 * S, 32 * S), Image.LANCZOS)), (x * S, y * S))


def widgets_art():
    img = Image.new("RGBA", (256 * S, 256 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    row_sprite(d, 0, 18, "normal")
    row_sprite(d, 18, 18, "hover")
    row_sprite(d, 36, 16, "normal")
    row_sprite(d, 52, 16, "hover")
    row_sprite(d, 68, 16, "selected")
    row_sprite(d, 84, 16, "selected_hover")
    row_sprite(d, 100, 16, "disabled")
    small_button(d, 168, 0, False)
    small_button(d, 168, 13, True)
    for index in range(20):
        img.alpha_composite(draw_icon(index), ((index % 16) * 16 * S, (120 + (index // 16) * 16) * S))
    for level in range(1, 6):
        pill(img, ((level - 1) % 3) * 66, 156 + ((level - 1) // 3) * 14, level)
    silhouette(img, 200, 156)
    return binary_alpha(img)


def main():
    kit = sys.argv[1]
    out = os.path.join(kit, "customnpcs", "assets", "redlakes", "textures", "gui")
    os.makedirs(out, exist_ok=True)
    art = window_art()
    for name, x0 in (("terminal_left.png", 0), ("terminal_right.png", 152)):
        sheet = Image.new("RGBA", (256 * S, 256 * S), (0, 0, 0, 0))
        sheet.paste(art.crop((x0 * S, 0, (x0 + 152) * S, 192 * S)), (0, 0))
        sheet.save(os.path.join(out, name), optimize=True)
    widgets_art().save(os.path.join(out, "terminal_widgets.png"), optimize=True)
    print("planches écrites dans", out)


if __name__ == "__main__":
    main()
