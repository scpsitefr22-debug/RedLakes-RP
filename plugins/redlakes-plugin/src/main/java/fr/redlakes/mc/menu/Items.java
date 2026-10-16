package fr.redlakes.mc.menu;

import org.bukkit.ChatColor;
import org.bukkit.Material;
import org.bukkit.enchantments.Enchantment;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemFlag;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.inventory.meta.SkullMeta;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Fabrique des icônes des menus. */
final class Items {

    private Items() {
    }

    static ItemStack icon(Material material, String name, String... lore) {
        return icon(material, 0, name, Arrays.asList(lore));
    }

    static ItemStack icon(Material material, int data, String name, List<String> lore) {
        ItemStack item = new ItemStack(material, 1, (short) data);
        ItemMeta meta = item.getItemMeta();
        meta.setDisplayName(ChatColor.RESET + name);
        meta.setLore(new ArrayList<>(lore));
        meta.addItemFlags(ItemFlag.values());
        item.setItemMeta(meta);
        return item;
    }

    /** Objet d'un mod du modpack (voir ModIcons), ou l'objet vanilla de secours s'il n'existe pas. */
    static ItemStack mod(String id, Material fallback, String name, List<String> lore) {
        Material material = Material.getMaterial(ModIcons.materialName(id));
        return icon(material != null ? material : fallback, 0, name, lore);
    }

    /** Case de décor (vitre noire, ou rouge pour les accents). */
    static ItemStack filler(boolean accent) {
        return icon(Material.STAINED_GLASS_PANE, accent ? 14 : 15, " ", new ArrayList<>());
    }

    /** Tête du joueur, avec son vrai skin (profil du joueur connecté : aucune recherche réseau). */
    static ItemStack head(Player owner, String name, List<String> lore) {
        ItemStack head = icon(Material.SKULL_ITEM, 3, name, lore);
        SkullMeta meta = (SkullMeta) head.getItemMeta();
        meta.setOwningPlayer(owner);
        head.setItemMeta(meta);
        return head;
    }

    /** Fait briller une icône (choix en cours). */
    static ItemStack glow(ItemStack item) {
        ItemMeta meta = item.getItemMeta();
        meta.addEnchant(Enchantment.DURABILITY, 1, true);
        meta.addItemFlags(ItemFlag.HIDE_ENCHANTS);
        item.setItemMeta(meta);
        return item;
    }

    /** Vitre grise : case décorative ou choix indisponible. */
    static ItemStack pane(String name, String... lore) {
        return icon(Material.STAINED_GLASS_PANE, 7, name, Arrays.asList(lore));
    }
}
