package fr.redlakes.mc.menu;

import fr.redlakes.mc.RedLakesPlugin;
import org.bukkit.Bukkit;
import org.bukkit.ChatColor;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerInteractEntityEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.event.player.PlayerSwapHandItemsEvent;
import org.bukkit.inventory.EquipmentSlot;

import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Ouvertures sans commande :
 * - accroupi + F (touche « échanger les mains », libre dans le modpack) → terminal ;
 * - clic droit sur une personne, main vide, debout → menu d'interaction
 *   (accroupi + clic droit main vide est déjà pris par Carry On).
 */
public final class MenuTriggers implements Listener {

    /** Rappel de la touche, une fois par joueur et par démarrage du serveur. */
    private static final long HINT_DELAY_TICKS = 15L * 20L;

    private final RedLakesPlugin plugin;
    private final TerminalMenus menus;
    private final TerminalWindows windows;
    private final Set<UUID> hinted = ConcurrentHashMap.newKeySet();

    public MenuTriggers(RedLakesPlugin plugin, TerminalMenus menus, TerminalWindows windows) {
        this.plugin = plugin;
        this.menus = menus;
        this.windows = windows;
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onSwapHands(PlayerSwapHandItemsEvent event) {
        if (!event.getPlayer().isSneaking()) {
            return;
        }
        event.setCancelled(true);
        if (!windows.openMain(event.getPlayer())) {
            menus.openMain(event.getPlayer());
        }
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onInteractPlayer(PlayerInteractEntityEvent event) {
        // L'événement arrive une fois par main : ne garder que la main principale.
        if (event.getHand() != EquipmentSlot.HAND || !(event.getRightClicked() instanceof Player)) {
            return;
        }
        Player viewer = event.getPlayer();
        Player target = (Player) event.getRightClicked();
        // Les PNJ Citizens sont des « joueurs » portant la métadonnée NPC.
        if (target.hasMetadata("NPC") || viewer.isSneaking()
                || viewer.getInventory().getItemInMainHand().getType() != Material.AIR) {
            return;
        }
        event.setCancelled(true);
        if (!windows.openInteraction(viewer, target)) {
            menus.openInteraction(viewer, target);
        }
    }

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        if (!hinted.add(player.getUniqueId())) {
            return;
        }
        Bukkit.getScheduler().runTaskLater(plugin, () -> {
            if (player.isOnline()) {
                player.sendMessage(ChatColor.GOLD + "[REDLAKES] " + ChatColor.WHITE + "Accroupis-toi et appuie sur "
                        + ChatColor.YELLOW + "F" + ChatColor.WHITE + " pour ouvrir ton terminal"
                        + ChatColor.GRAY + " (ou /menu).");
            }
        }, HINT_DELAY_TICKS);
    }

    @EventHandler
    public void onQuit(PlayerQuitEvent event) {
        plugin.getChatPreferences().cancelWhisper(event.getPlayer().getUniqueId());
        windows.forget(event.getPlayer().getUniqueId());
    }
}
