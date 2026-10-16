package fr.redlakes.mc.menu;

import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.InventoryHolder;
import org.bukkit.inventory.ItemStack;

import java.util.HashMap;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Menu en coffre : chaque case porte une icône et, éventuellement, une
 * action au clic. Rien ne peut être pris ni déposé (voir MenuListener).
 * Titre limité à 32 caractères par Minecraft 1.12.
 */
public final class Menu implements InventoryHolder {

    private final Inventory inventory;
    private final Map<Integer, Consumer<Player>> actions = new HashMap<>();

    public Menu(String title, int rows) {
        String safeTitle = title.length() > 32 ? title.substring(0, 32) : title;
        this.inventory = Bukkit.createInventory(this, Math.max(1, Math.min(6, rows)) * 9, safeTitle);
    }

    public Menu set(int slot, ItemStack icon, Consumer<Player> action) {
        inventory.setItem(slot, icon);
        if (action != null) {
            actions.put(slot, action);
        }
        return this;
    }

    public Menu set(int slot, ItemStack icon) {
        return set(slot, icon, null);
    }

    /** Habille les cases vides : vitres noires, coins du haut en rouge. */
    public Menu frame() {
        int size = inventory.getSize();
        for (int slot = 0; slot < size; slot++) {
            if (inventory.getItem(slot) == null) {
                boolean corner = slot == 0 || slot == 8;
                inventory.setItem(slot, Items.filler(corner));
            }
        }
        return this;
    }

    Consumer<Player> actionAt(int slot) {
        return actions.get(slot);
    }

    public void open(Player player) {
        player.openInventory(inventory);
    }

    @Override
    public Inventory getInventory() {
        return inventory;
    }
}
