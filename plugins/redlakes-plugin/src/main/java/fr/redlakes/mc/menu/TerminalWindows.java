package fr.redlakes.mc.menu;

import fr.redlakes.mc.RedLakesPlugin;
import fr.redlakes.mc.chat.ChatChannel;
import fr.redlakes.mc.chat.OperationCard;
import fr.redlakes.mc.core.ConnectionState;
import fr.redlakes.mc.player.MinecraftSession;
import org.bukkit.Bukkit;
import org.bukkit.ChatColor;
import org.bukkit.entity.Player;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;

/**
 * Le terminal en vraie fenêtre (style menu GTA), par-dessus les menus en
 * coffre de TerminalMenus qui restent le secours : mod absent, option
 * désactivée (terminal.window dans config.yml), joueur hors Fondation (le
 * bandeau est celui de la Fondation et la ville ignore tout du Site-12) ou
 * identité pas encore synchronisée.
 */
public final class TerminalWindows {

    private static final String PREFIX = ChatColor.GOLD + "[REDLAKES] " + ChatColor.WHITE;
    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("HH:mm");

    /** Fenêtre ouverte d'un joueur et ce que font ses boutons. */
    private static final class Open {
        final int id;
        final Window<String> window;
        final Map<String, Consumer<Player>> actions;

        Open(int id, Window<String> window, Map<String, Consumer<Player>> actions) {
            this.id = id;
            this.window = window;
            this.actions = actions;
        }
    }

    private final RedLakesPlugin plugin;
    private final TerminalMenus menus;
    private final Map<UUID, Open> open = new ConcurrentHashMap<>();
    /** Chaque ouverture a son numéro : un clic arrivé d'une fenêtre déjà remplacée est ignoré. */
    private final AtomicInteger nextId = new AtomicInteger(7300);
    private CustomGuiBridge bridge;

    public TerminalWindows(RedLakesPlugin plugin, TerminalMenus menus) {
        this.plugin = plugin;
        this.menus = menus;
    }

    public void enable() {
        if (!plugin.getConfig().getBoolean("terminal.window", true)) {
            plugin.getLogger().info("Terminal en fenêtre désactivé (terminal.window) : menus coffre.");
            return;
        }
        bridge = CustomGuiBridge.create(plugin, this::onButton);
        if (bridge != null) {
            plugin.getLogger().info("Terminal en fenêtre actif (Custom NPCs).");
        }
    }

    public void disable() {
        if (bridge != null) {
            bridge.close();
            bridge = null;
        }
        open.clear();
    }

    public void forget(UUID player) {
        open.remove(player);
    }

    private boolean usable(MinecraftSession session) {
        return bridge != null && session != null && IdentityCard.isFoundation(session);
    }

    // ── Fenêtres ──────────────────────────────────────────────────────────

    /** Terminal principal ; false = rien d'ouvert, l'appelant ouvre le menu coffre. */
    public boolean openMain(Player player) {
        MinecraftSession session = menus.session(player);
        if (!usable(session)) {
            return false;
        }
        TerminalLayout.Screen screen = screen(player, session, "Terminal personnel — Site-12");
        Map<String, Consumer<Player>> actions = new HashMap<>();

        screen.rows.add(TerminalLayout.Row.of("report", TerminalLayout.ICON_REPORT, "Rédiger un rapport", "",
                TerminalLayout.GRAY, Arrays.asList(ChatColor.WHITE + "Rédiger un rapport",
                        ChatColor.GRAY + "Incident, demande d'autorisation,",
                        ChatColor.GRAY + "mémo ou équipement — sur papier,",
                        ChatColor.GRAY + "transmis au CORE à la signature.")));
        actions.put("report", p -> plugin.getReportMenu().open(p, session));

        MinecraftSession.EventAssignment assignment = session.eventAssignment;
        List<String> operationHover = new ArrayList<>();
        if (assignment == null) {
            operationHover.add(ChatColor.GRAY + "Aucune opération en cours.");
        } else {
            operationHover.add(ChatColor.RED + "" + ChatColor.BOLD + "OPÉRATION EN COURS");
            operationHover.add(ChatColor.WHITE + assignment.eventTitle);
            operationHover.add(ChatColor.GRAY + "Fonction : " + ChatColor.RED + assignment.roleLabel);
            if (assignment.sector != null && !assignment.sector.isEmpty()) {
                operationHover.add(ChatColor.GRAY + "Secteur : " + ChatColor.WHITE + assignment.sector);
            }
            operationHover.add(ChatColor.YELLOW + "Clic : ma carte d'affectation");
        }
        screen.rows.add(TerminalLayout.Row.of("operation", TerminalLayout.ICON_OPERATION, "Opération",
                assignment != null ? "En cours" : "Aucune",
                assignment != null ? TerminalLayout.RED : TerminalLayout.DIM, operationHover));
        actions.put("operation", p -> {
            p.closeInventory();
            if (session.eventAssignment != null) {
                OperationCard.send(p, session.eventAssignment);
            } else {
                p.sendMessage(ChatColor.GRAY + "Aucune affectation d'opération en cours.");
            }
        });

        List<MinecraftSession.Mission> missions = session.missions != null
                ? session.missions : Collections.<MinecraftSession.Mission>emptyList();
        List<String> missionsHover = new ArrayList<>();
        if (missions.isEmpty()) {
            missionsHover.add(ChatColor.GRAY + "Aucune mission en cours.");
        }
        for (int i = 0; i < Math.min(5, missions.size()); i++) {
            missionsHover.add(ChatColor.YELLOW + "• " + ChatColor.WHITE + missions.get(i).title);
        }
        if (missions.size() > 5) {
            missionsHover.add(ChatColor.GRAY + "… et " + (missions.size() - 5) + " autre(s)");
        }
        screen.rows.add(TerminalLayout.Row.of("missions", TerminalLayout.ICON_MISSIONS, "Missions",
                missions.isEmpty() ? "Aucune" : String.valueOf(missions.size()),
                missions.isEmpty() ? TerminalLayout.DIM : TerminalLayout.YELLOW, missionsHover));
        actions.put("missions", p -> {
            p.closeInventory();
            TerminalMenus.sendMissions(p, session);
        });

        ChatChannel current = plugin.getChatPreferences().channelOf(player.getUniqueId());
        // « Canal » seul : avec la valeur à droite, « Canal de discussion » ne tient pas dans la ligne.
        screen.rows.add(TerminalLayout.Row.of("channels", TerminalLayout.ICON_CHANNEL, "Canal",
                current.label, TerminalLayout.AQUA, Arrays.asList(
                        ChatColor.WHITE + "Canal de discussion",
                        ChatColor.GRAY + "Actuel : " + ChatColor.AQUA + current.label,
                        ChatColor.DARK_GRAY + current.description)));
        actions.put("channels", this::openChannelsOrChest);

        screen.rows.add(TerminalLayout.Row.of("sync", TerminalLayout.ICON_SYNC, "Resynchroniser", "",
                TerminalLayout.GRAY, Arrays.asList(ChatColor.GRAY + "Recharge ton personnage depuis le CORE",
                        ChatColor.GRAY + "(grade, affectation, opération…).")));
        actions.put("sync", menus::requestSync);

        screen.rows.add(TerminalLayout.Row.of("help", TerminalLayout.ICON_HELP, "Aide", "", TerminalLayout.GRAY,
                helpLines()));
        actions.put("help", p -> {
            p.closeInventory();
            for (String line : helpLines()) {
                p.sendMessage(line);
            }
        });

        if (TerminalMenus.isStaff(player)) {
            screen.rows.add(TerminalLayout.Row.of("staff", TerminalLayout.ICON_STAFF, "Outils staff", "Staff",
                    TerminalLayout.RED, Arrays.asList(ChatColor.GRAY + "Joueurs connectés, dossiers,",
                            ChatColor.GRAY + "état du CORE, resynchronisation.")));
            actions.put("staff", menus::openStaff);
        }

        actions.put("close", Player::closeInventory);
        return show(player, screen, actions);
    }

    public boolean openChannels(Player player) {
        MinecraftSession session = menus.session(player);
        if (!usable(session)) {
            return false;
        }
        TerminalLayout.Screen screen = screen(player, session, "Canal de discussion");
        screen.compact = true;
        screen.footerLabel = "Retour";
        screen.footerAction = "back";
        Map<String, Consumer<Player>> actions = new HashMap<>();
        ChatChannel current = plugin.getChatPreferences().channelOf(player.getUniqueId());
        boolean staff = TerminalMenus.isStaff(player);
        for (ChatChannel channel : ChatChannel.values()) {
            boolean available = channel.isAvailable(session, staff);
            boolean selected = channel == current;
            List<String> hover = Arrays.asList(ChatColor.GRAY + channel.description,
                    selected ? ChatColor.GREEN + "Canal actuel" : ChatColor.YELLOW + "Clic : parler sur ce canal");
            screen.rows.add(new TerminalLayout.Row("channel:" + channel.name(), channelIcon(channel), channel.label,
                    selected ? "Actuel" : available ? "" : "Indisponible",
                    selected ? TerminalLayout.GREEN : TerminalLayout.DIM, hover, available, selected));
            if (available) {
                actions.put("channel:" + channel.name(), p -> {
                    plugin.getChatPreferences().setChannel(p.getUniqueId(), channel);
                    p.closeInventory();
                    p.sendMessage(PREFIX + "Tes messages vont maintenant sur le canal "
                            + ChatColor.AQUA + channel.label + ChatColor.WHITE + ".");
                });
            }
        }
        actions.put("back", this::openMainOrChest);
        return show(player, screen, actions);
    }

    /** Clic droit sur une personne : la carte affichée à gauche est la sienne, celle qu'on peut montrer. */
    public boolean openInteraction(Player viewer, Player target) {
        MinecraftSession session = menus.session(viewer);
        if (!usable(session)) {
            return false;
        }
        TerminalLayout.Screen screen = screen(viewer, session, "Interaction — personne en face");
        Map<String, Consumer<Player>> actions = new HashMap<>();
        screen.rows.add(TerminalLayout.Row.of("show", TerminalLayout.ICON_SHOW_CARD, "Montrer ma carte", "",
                TerminalLayout.GRAY, Arrays.asList(ChatColor.GRAY + "Présente ta carte à cette personne.")));
        actions.put("show", p -> {
            p.closeInventory();
            menus.showCard(p, target);
        });
        screen.rows.add(TerminalLayout.Row.of("whisper", TerminalLayout.ICON_MESSAGE, "Message privé", "",
                TerminalLayout.GRAY, Arrays.asList(ChatColor.GRAY + "Ton prochain message dans le chat",
                        ChatColor.GRAY + "ne sera lu que par cette personne.")));
        actions.put("whisper", p -> {
            p.closeInventory();
            plugin.getChatPreferences().startWhisper(p.getUniqueId(), target.getUniqueId(), System.currentTimeMillis());
            p.sendMessage(PREFIX + "Écris ton message dans le chat"
                    + ChatColor.GRAY + " (ou « annuler »). Il ne sera lu que par cette personne.");
        });
        if (TerminalMenus.isStaff(viewer)) {
            screen.rows.add(TerminalLayout.Row.of("dossier", TerminalLayout.ICON_DOSSIER, "Dossier", "Staff",
                    TerminalLayout.RED, Arrays.asList(ChatColor.GRAY + "Pseudo, personnage, grade, sanctions…")));
            actions.put("dossier", p -> {
                p.closeInventory();
                menus.sendStaffDossier(p, target);
            });
        }
        actions.put("close", Player::closeInventory);
        return show(viewer, screen, actions);
    }

    private void openMainOrChest(Player player) {
        if (!openMain(player)) {
            menus.openMain(player);
        }
    }

    private void openChannelsOrChest(Player player) {
        if (!openChannels(player)) {
            menus.openChannels(player);
        }
    }

    // ── Commun ────────────────────────────────────────────────────────────

    private TerminalLayout.Screen screen(Player player, MinecraftSession session, String subtitle) {
        TerminalLayout.Screen screen = new TerminalLayout.Screen();
        screen.subtitle = subtitle;
        screen.clock = LocalTime.now().format(CLOCK);
        ConnectionState state = plugin.getConnectionManager().getState();
        String dot = state == ConnectionState.ONLINE ? "§a" : state == ConnectionState.DEGRADED ? "§e" : "§c";
        screen.status = "§7Liaison CORE " + dot + "●";

        TerminalLayout.Card card = screen.card;
        card.name = IdentityCard.name(session);
        card.grade = session.grade != null ? session.grade.name : null;
        card.department = session.department != null ? session.department.name : null;
        card.team = session.team != null ? session.team.name : null;
        card.matricule = IdentityCard.matricule(player.getUniqueId());
        card.clearance = IdentityCard.showsClearance(session) ? session.grade.clearanceLevel : 0;
        card.face = SkinFace.textureLocation(texturesProperty(player), player.getUniqueId());
        return screen;
    }

    private boolean show(Player player, TerminalLayout.Screen screen, Map<String, Consumer<Player>> actions) {
        Window<String> window = TerminalLayout.build(screen);
        int id = nextId.incrementAndGet();
        if (!bridge.show(player, window, id)) {
            return false;
        }
        open.put(player.getUniqueId(), new Open(id, window, actions));
        return true;
    }

    private void onButton(UUID uuid, int guiId, int buttonId) {
        Player player = Bukkit.getPlayer(uuid);
        Open current = open.get(uuid);
        if (player == null || current == null || current.id != guiId) {
            return;
        }
        String key = current.window.actionOf(buttonId);
        Consumer<Player> action = key != null ? current.actions.get(key) : null;
        if (action != null) {
            action.accept(player);
        }
    }

    private static int channelIcon(ChatChannel channel) {
        switch (channel) {
            case GLOBAL: return TerminalLayout.ICON_GLOBAL;
            case LOCAL: return TerminalLayout.ICON_LOCAL;
            case FACTION: return TerminalLayout.ICON_FACTION;
            case DEPARTMENT: return TerminalLayout.ICON_DEPARTMENT;
            case TEAM: return TerminalLayout.ICON_TEAM;
            case OPERATION: return TerminalLayout.ICON_OPERATION;
            case OOC: return TerminalLayout.ICON_OOC;
            default: return TerminalLayout.ICON_STAFF;
        }
    }

    private static List<String> helpLines() {
        return Arrays.asList(
                ChatColor.YELLOW + "Accroupi + F" + ChatColor.GRAY + " : ce terminal",
                ChatColor.YELLOW + "Clic droit sur une personne" + ChatColor.GRAY + " (main vide) :",
                ChatColor.GRAY + "  montrer ta carte, message privé",
                ChatColor.YELLOW + "/menu" + ChatColor.GRAY + " : ce terminal, si F ne marche pas",
                ChatColor.YELLOW + "/menu coffre" + ChatColor.GRAY + " : l'ancien menu, si la fenêtre s'affiche mal");
    }

    /** Valeur « textures » du profil Mojang du joueur (CraftPlayer.getProfile()), ou null. */
    private static String texturesProperty(Player player) {
        try {
            Object profile = player.getClass().getMethod("getProfile").invoke(player);
            Object properties = profile.getClass().getMethod("getProperties").invoke(profile);
            Collection<?> values = (Collection<?>) properties.getClass().getMethod("get", Object.class)
                    .invoke(properties, "textures");
            for (Object property : values) {
                return (String) property.getClass().getMethod("getValue").invoke(property);
            }
        } catch (Throwable ignored) {
            // Profil illisible : visage par défaut (Steve / Alex).
        }
        return null;
    }
}
