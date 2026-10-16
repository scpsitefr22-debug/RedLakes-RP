package fr.redlakes.mc.menu;

import fr.redlakes.mc.RedLakesPlugin;
import fr.redlakes.mc.chat.ChatChannel;
import fr.redlakes.mc.chat.OperationCard;
import fr.redlakes.mc.core.ConnectionManager;
import fr.redlakes.mc.core.ConnectionState;
import fr.redlakes.mc.player.MinecraftSession;
import org.bukkit.Bukkit;
import org.bukkit.ChatColor;
import org.bukkit.Material;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Le terminal personnel : tout ce que le joueur faisait avec des commandes,
 * accessible par menus (accroupi + F, ou /menu en secours), dans l'esprit des
 * menus de GMod DarkRP ou GTA RP. Lecture du cache de session uniquement ;
 * les seules actions qui touchent le CORE (rapport, resynchronisation)
 * réutilisent les chemins existants.
 */
public final class TerminalMenus {

    /** Anti-spam de la resynchronisation : chaque appel coûte une requête CORE. */
    private static final long SYNC_COOLDOWN_MS = 10_000L;
    private static final String PREFIX = ChatColor.GOLD + "[REDLAKES] " + ChatColor.WHITE;

    private final RedLakesPlugin plugin;
    private final Map<UUID, Long> lastSync = new ConcurrentHashMap<>();

    public TerminalMenus(RedLakesPlugin plugin) {
        this.plugin = plugin;
    }

    private MinecraftSession session(Player player) {
        MinecraftSession session = plugin.getSessionCache().getStale(player.getUniqueId());
        return session != null && session.hasCharacter ? session : null;
    }

    private static boolean isStaff(Player player) {
        return player.hasPermission("redlakes.staff");
    }

    // ── Terminal ───────────────────────────────────────────────────────────

    public void openMain(Player player) {
        MinecraftSession session = session(player);
        Menu menu = new Menu(ChatColor.DARK_RED + "■ " + ChatColor.DARK_GRAY + "Terminal personnel", 3);

        if (session == null) {
            menu.set(13, Items.icon(Material.BARRIER, ChatColor.RED + "Identité non synchronisée",
                    ChatColor.GRAY + "Ton personnage n'est pas encore chargé",
                    ChatColor.GRAY + "depuis le CORE (ou ton compte n'est pas lié).",
                    "", ChatColor.YELLOW + "Clic : réessayer maintenant"), this::requestSync);
            menu.set(26, helpIcon());
            if (isStaff(player)) {
                menu.set(18, staffIcon(), this::openStaff);
            }
            menu.frame().open(player);
            return;
        }

        List<String> card = new ArrayList<>(Cards.lore(session, player.getUniqueId()));
        card.add("");
        card.add(ChatColor.YELLOW + "Clic : l'afficher dans ton chat");
        menu.set(4, cardIcon(player, session, ChatColor.WHITE + "" + ChatColor.BOLD + IdentityCard.name(session), card),
                p -> Cards.send(p, session, p.getUniqueId()));

        menu.set(10, Items.mod(ModIcons.REPORT, Material.BOOK_AND_QUILL, ChatColor.WHITE + "Rédiger un rapport",
                Arrays.asList(ChatColor.GRAY + "Incident, demande d'autorisation,",
                        ChatColor.GRAY + "mémo ou équipement — sur papier,",
                        ChatColor.GRAY + "transmis au CORE à la signature.",
                        "", ChatColor.YELLOW + "Clic : choisir le type")),
                p -> plugin.getReportMenu().open(p, session));

        menu.set(12, operationIcon(session), p -> {
            p.closeInventory();
            if (session.eventAssignment != null) {
                OperationCard.send(p, session.eventAssignment);
            } else {
                p.sendMessage(ChatColor.GRAY + "Aucune affectation d'opération en cours.");
            }
        });

        menu.set(14, missionsIcon(session), p -> {
            p.closeInventory();
            sendMissions(p, session);
        });

        ChatChannel current = plugin.getChatPreferences().channelOf(player.getUniqueId());
        menu.set(16, Items.mod(ModIcons.CHANNEL, Material.SIGN, ChatColor.WHITE + "Canal de discussion",
                Arrays.asList(ChatColor.GRAY + "Actuel : " + ChatColor.AQUA + current.label,
                        ChatColor.DARK_GRAY + current.description,
                        "", ChatColor.YELLOW + "Clic : changer de canal")), this::openChannels);

        menu.set(22, Items.icon(Material.WATCH, ChatColor.WHITE + "Resynchroniser",
                ChatColor.GRAY + "Recharge ton personnage depuis le CORE",
                ChatColor.GRAY + "(grade, affectation, opération…).",
                "", ChatColor.YELLOW + "Clic : resynchroniser"), this::requestSync);

        menu.set(18, helpIcon());
        if (isStaff(player)) {
            menu.set(26, staffIcon(), this::openStaff);
        }
        menu.frame().open(player);
    }

    /**
     * La carte du personnage : carte d'accès SCP du niveau d'habilitation pour
     * qui en a une, sinon la tête du skin (carte d'identité de la ville).
     */
    private static org.bukkit.inventory.ItemStack cardIcon(Player owner, MinecraftSession session, String name, List<String> lore) {
        if (IdentityCard.showsClearance(session)
                && Material.getMaterial(ModIcons.materialName(ModIcons.accessCard(session.grade.clearanceLevel))) != null) {
            return Items.mod(ModIcons.accessCard(session.grade.clearanceLevel), Material.PAPER, name, lore);
        }
        return Items.head(owner, name, lore);
    }

    private static org.bukkit.inventory.ItemStack operationIcon(MinecraftSession session) {
        if (session.eventAssignment == null) {
            return Items.mod(ModIcons.OPERATION, Material.COMPASS, ChatColor.GRAY + "Opération",
                    Arrays.asList(ChatColor.DARK_GRAY + "Aucune opération en cours."));
        }
        MinecraftSession.EventAssignment a = session.eventAssignment;
        List<String> lore = new ArrayList<>();
        lore.add(ChatColor.WHITE + a.eventTitle);
        lore.add(ChatColor.GRAY + "Fonction : " + ChatColor.RED + a.roleLabel);
        if (a.sector != null && !a.sector.isEmpty()) {
            lore.add(ChatColor.GRAY + "Secteur : " + ChatColor.WHITE + a.sector);
        }
        lore.add("");
        lore.add(ChatColor.YELLOW + "Clic : afficher ma carte d'affectation");
        return Items.glow(Items.mod(ModIcons.OPERATION, Material.COMPASS, ChatColor.RED + "" + ChatColor.BOLD + "OPÉRATION EN COURS", lore));
    }

    private static org.bukkit.inventory.ItemStack missionsIcon(MinecraftSession session) {
        List<MinecraftSession.Mission> missions = session.missions != null ? session.missions : Collections.emptyList();
        List<String> lore = new ArrayList<>();
        if (missions.isEmpty()) {
            lore.add(ChatColor.DARK_GRAY + "Aucune mission en cours.");
            return Items.mod(ModIcons.MISSIONS, Material.PAPER, ChatColor.GRAY + "Missions", lore);
        }
        for (int i = 0; i < Math.min(5, missions.size()); i++) {
            lore.add(ChatColor.YELLOW + "• " + ChatColor.WHITE + missions.get(i).title);
        }
        if (missions.size() > 5) {
            lore.add(ChatColor.GRAY + "… et " + (missions.size() - 5) + " autre(s)");
        }
        lore.add("");
        lore.add(ChatColor.YELLOW + "Clic : détail dans le chat");
        return Items.mod(ModIcons.MISSIONS, Material.PAPER, ChatColor.WHITE + "Missions (" + missions.size() + ")", lore);
    }

    private static org.bukkit.inventory.ItemStack helpIcon() {
        return Items.icon(Material.BOOK, ChatColor.WHITE + "Aide",
                ChatColor.YELLOW + "Accroupi + F" + ChatColor.GRAY + " : ce terminal",
                ChatColor.YELLOW + "Clic droit sur une personne" + ChatColor.GRAY + " (main vide) :",
                ChatColor.GRAY + "  montrer ta carte, message privé",
                ChatColor.YELLOW + "/menu" + ChatColor.GRAY + " : ce terminal, si F ne marche pas");
    }

    private static org.bukkit.inventory.ItemStack staffIcon() {
        return Items.icon(Material.COMMAND, ChatColor.RED + "Outils staff",
                ChatColor.GRAY + "Joueurs connectés, dossiers,",
                ChatColor.GRAY + "état du CORE, resynchronisation.",
                "", ChatColor.YELLOW + "Clic : ouvrir");
    }

    // ── Canaux de discussion ───────────────────────────────────────────────

    public void openChannels(Player player) {
        MinecraftSession session = session(player);
        ChatChannel current = plugin.getChatPreferences().channelOf(player.getUniqueId());
        Menu menu = new Menu(ChatColor.DARK_RED + "■ " + ChatColor.DARK_GRAY + "Canal de discussion", 2);
        Material[] icons = {Material.SIGN, Material.TORCH, Material.IRON_CHESTPLATE, Material.BOOKSHELF,
                Material.LEATHER_HELMET, Material.COMPASS, Material.CAKE, Material.COMMAND};
        ChatChannel[] channels = ChatChannel.values();
        for (int i = 0; i < channels.length; i++) {
            ChatChannel channel = channels[i];
            if (!channel.isAvailable(session, isStaff(player))) {
                menu.set(i, Items.pane(ChatColor.DARK_GRAY + channel.label,
                        ChatColor.DARK_GRAY + "Indisponible pour ton personnage."));
                continue;
            }
            boolean selected = channel == current;
            String label = (selected ? ChatColor.GREEN + "▶ " : ChatColor.WHITE.toString()) + channel.label;
            List<String> lore = Arrays.asList(ChatColor.GRAY + channel.description, "",
                    selected ? ChatColor.GREEN + "Canal actuel" : ChatColor.YELLOW + "Clic : parler sur ce canal");
            org.bukkit.inventory.ItemStack icon = channel == ChatChannel.GLOBAL
                    ? Items.mod(ModIcons.INTERCOM, icons[i], label, lore)
                    : Items.icon(icons[i], 0, label, lore);
            menu.set(i, selected ? Items.glow(icon) : icon, p -> {
                plugin.getChatPreferences().setChannel(p.getUniqueId(), channel);
                p.closeInventory();
                p.sendMessage(PREFIX + "Tes messages vont maintenant sur le canal "
                        + ChatColor.AQUA + channel.label + ChatColor.WHITE + ".");
            });
        }
        menu.set(13, backIcon(), this::openMain);
        menu.frame().open(player);
    }

    // ── Staff ──────────────────────────────────────────────────────────────

    public void openStaff(Player viewer) {
        if (!isStaff(viewer)) {
            return;
        }
        List<Player> online = new ArrayList<>(Bukkit.getOnlinePlayers());
        online.removeIf(p -> p.hasMetadata("NPC"));
        int count = Math.min(45, online.size());
        int rows = Math.min(6, (count + 8) / 9 + 1);
        Menu menu = new Menu(ChatColor.DARK_RED + "■ " + ChatColor.DARK_GRAY + "Staff — en ligne", rows);
        for (int i = 0; i < count; i++) {
            Player target = online.get(i);
            MinecraftSession session = session(target);
            List<String> lore = new ArrayList<>();
            if (session == null) {
                lore.add(ChatColor.RED + "Aucun personnage synchronisé");
            } else {
                lore.addAll(Cards.lore(session, target.getUniqueId()));
            }
            lore.add("");
            lore.add(ChatColor.YELLOW + "Clic : dossier complet dans le chat");
            menu.set(i, Items.head(target, ChatColor.WHITE + target.getName(), lore), p -> {
                p.closeInventory();
                sendStaffDossier(p, target);
            });
        }
        int last = rows * 9;
        menu.set(last - 9, backIcon(), this::openMain);
        menu.set(last - 5, coreStatusIcon());
        menu.set(last - 1, Items.icon(Material.WATCH, ChatColor.WHITE + "Resynchroniser tout le monde",
                ChatColor.GRAY + "Utile juste après avoir lancé ou clos",
                ChatColor.GRAY + "une opération sur le site.",
                "", ChatColor.YELLOW + "Clic : lancer"), p -> {
            p.closeInventory();
            plugin.refreshOnlinePlayersAsync();
            p.sendMessage(PREFIX + "Resynchronisation CORE lancée pour tous les joueurs connectés.");
        });
        menu.frame().open(viewer);
    }

    private org.bukkit.inventory.ItemStack coreStatusIcon() {
        ConnectionManager connection = plugin.getConnectionManager();
        ConnectionState state = connection.getState();
        ChatColor color = state == ConnectionState.ONLINE ? ChatColor.GREEN
                : state == ConnectionState.DEGRADED ? ChatColor.YELLOW : ChatColor.RED;
        long lastSuccess = connection.getLastSuccessAt();
        String lastSync = lastSuccess < 0 ? "jamais" : "il y a " + ((System.currentTimeMillis() - lastSuccess) / 1000) + " s";
        return Items.icon(Material.REDSTONE_COMPARATOR, ChatColor.WHITE + "État du CORE",
                ChatColor.GRAY + "État : " + color + state,
                ChatColor.GRAY + "Latence : " + ChatColor.WHITE + connection.getLastLatencyMs() + " ms",
                ChatColor.GRAY + "Dernière synchro : " + ChatColor.WHITE + lastSync,
                ChatColor.GRAY + "Rapports en attente d'envoi : " + ChatColor.WHITE + plugin.getOutbox().size());
    }

    private void sendStaffDossier(Player viewer, Player target) {
        MinecraftSession session = session(target);
        viewer.sendMessage(ChatColor.RED + "━━━ Dossier staff : " + ChatColor.WHITE + target.getName() + ChatColor.RED + " ━━━");
        if (session == null) {
            viewer.sendMessage(ChatColor.GRAY + "Aucun personnage synchronisé (compte non lié ou CORE injoignable).");
            return;
        }
        viewer.sendMessage(ChatColor.GRAY + "Personnage : " + ChatColor.WHITE + IdentityCard.name(session));
        if (session.faction != null) {
            viewer.sendMessage(ChatColor.GRAY + "Faction : " + ChatColor.WHITE + session.faction.name);
        }
        for (IdentityCard.Field field : IdentityCard.fields(session, target.getUniqueId())) {
            viewer.sendMessage(ChatColor.GRAY + field.label + " : " + ChatColor.WHITE + field.value);
        }
        if (session.eventAssignment != null) {
            viewer.sendMessage(ChatColor.GRAY + "Opération : " + ChatColor.WHITE + session.eventAssignment.eventTitle
                    + ChatColor.GRAY + " — " + ChatColor.RED + session.eventAssignment.roleLabel);
        }
        int missions = session.missions != null ? session.missions.size() : 0;
        viewer.sendMessage(ChatColor.GRAY + "Missions en cours : " + ChatColor.WHITE + missions);
        List<MinecraftSession.Sanction> sanctions = session.activeSanctions != null
                ? session.activeSanctions : Collections.emptyList();
        viewer.sendMessage(ChatColor.GRAY + "Sanctions actives : " + (sanctions.isEmpty() ? ChatColor.WHITE + "aucune"
                : ChatColor.RED + String.valueOf(sanctions.size())));
        for (MinecraftSession.Sanction sanction : sanctions) {
            viewer.sendMessage(ChatColor.DARK_GRAY + "  • " + sanction.type + (sanction.reason != null ? " — " + sanction.reason : ""));
        }
    }

    // ── Interaction avec une personne (clic droit, main vide) ─────────────

    public void openInteraction(Player viewer, Player target) {
        Menu menu = new Menu(ChatColor.DARK_RED + "■ " + ChatColor.DARK_GRAY + "Interaction", 1);
        // Pas de nom dans le titre : on ne connaît pas l'identité de quelqu'un tant qu'il ne l'a pas montrée.
        MinecraftSession own = session(viewer);
        List<String> showLore = Arrays.asList(ChatColor.GRAY + "Présente ta carte à cette personne.",
                "", ChatColor.YELLOW + "Clic : montrer");
        org.bukkit.inventory.ItemStack showIcon = own != null
                ? cardIcon(viewer, own, ChatColor.WHITE + "Montrer ma carte", showLore)
                : Items.icon(Material.NAME_TAG, 0, ChatColor.WHITE + "Montrer ma carte", showLore);
        menu.set(2, showIcon, p -> {
            p.closeInventory();
            showCard(p, target);
        });
        menu.set(4, Items.mod(ModIcons.PHONE, Material.FEATHER, ChatColor.WHITE + "Message privé",
                Arrays.asList(ChatColor.GRAY + "Ton prochain message dans le chat",
                        ChatColor.GRAY + "ne sera lu que par cette personne.",
                        "", ChatColor.YELLOW + "Clic : écrire")), p -> {
            p.closeInventory();
            plugin.getChatPreferences().startWhisper(p.getUniqueId(), target.getUniqueId(), System.currentTimeMillis());
            p.sendMessage(PREFIX + "Écris ton message dans le chat"
                    + ChatColor.GRAY + " (ou « annuler »). Il ne sera lu que par cette personne.");
        });
        if (isStaff(viewer)) {
            menu.set(6, Items.icon(Material.COMMAND, ChatColor.RED + "Dossier (staff)",
                    ChatColor.GRAY + "Pseudo, personnage, grade, sanctions…",
                    "", ChatColor.YELLOW + "Clic : afficher dans le chat"), p -> {
                p.closeInventory();
                sendStaffDossier(p, target);
            });
        }
        menu.frame().open(viewer);
    }

    private void showCard(Player owner, Player target) {
        MinecraftSession session = session(owner);
        if (session == null) {
            owner.sendMessage(ChatColor.GRAY + "Ton identité n'est pas encore synchronisée : pas de carte à montrer.");
            return;
        }
        if (!target.isOnline() || !target.getWorld().equals(owner.getWorld())
                || target.getLocation().distance(owner.getLocation()) > 6) {
            owner.sendMessage(ChatColor.GRAY + "Cette personne est trop loin pour voir ta carte.");
            return;
        }
        target.sendMessage(ChatColor.GRAY + "On te présente une carte :");
        Cards.send(target, session, owner.getUniqueId());
        owner.sendMessage(PREFIX + "Tu as montré ta carte.");
    }

    // ── Actions partagées avec les commandes ──────────────────────────────

    /** Resynchronisation du joueur, avec anti-spam (menu et /rl sync). */
    public void requestSync(Player player) {
        player.closeInventory();
        long now = System.currentTimeMillis();
        Long last = lastSync.get(player.getUniqueId());
        if (last != null && now - last < SYNC_COOLDOWN_MS) {
            player.sendMessage(ChatColor.GRAY + "Patiente quelques secondes avant de resynchroniser.");
            return;
        }
        lastSync.put(player.getUniqueId(), now);
        plugin.refreshPlayerAsync(player);
        player.sendMessage(ChatColor.GRAY + "Synchronisation avec le CORE en cours...");
    }

    /** Liste des missions dans le chat (menu et /rl missions). */
    public static void sendMissions(Player player, MinecraftSession session) {
        if (session.missions == null || session.missions.isEmpty()) {
            player.sendMessage(ChatColor.GRAY + "Aucune mission en cours.");
            return;
        }
        player.sendMessage(ChatColor.GOLD + "=== Missions en cours ===");
        for (MinecraftSession.Mission mission : session.missions) {
            String suffix = mission.isTeamMission ? ChatColor.DARK_GRAY + " (équipe)" : "";
            player.sendMessage(ChatColor.YELLOW + "- " + mission.title + suffix);
            if (mission.description != null && !mission.description.isEmpty()) {
                player.sendMessage(ChatColor.GRAY + "  " + mission.description);
            }
        }
    }

    private static org.bukkit.inventory.ItemStack backIcon() {
        return Items.icon(Material.ARROW, ChatColor.GRAY + "Retour", ChatColor.DARK_GRAY + "Terminal personnel");
    }
}
