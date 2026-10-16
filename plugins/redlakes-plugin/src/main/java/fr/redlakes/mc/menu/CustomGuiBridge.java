package fr.redlakes.mc.menu;

import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.Collection;
import java.util.UUID;
import java.util.logging.Level;

/**
 * Pont vers les fenêtres de Custom NPCs (mod présent sur le serveur et chez
 * chaque joueur) : le plugin décrit une fenêtre, le mod l'affiche côté client
 * et renvoie les clics. Tout passe par réflexion — le plugin se charge et
 * retombe sur les menus en coffre si le mod manque ou change.
 *
 * Les clics arrivent sur le bus d'événements du mod (NpcAPI.events(), où
 * CustomGuiController.onButton publie CustomGuiEvent.ButtonEvent). On s'y
 * abonne en inscrivant directement un écouteur dans la liste du type
 * d'événement : EventBus.register(Object) fabriquerait une classe dans le
 * chargeur de Forge, qui ne voit pas les classes du plugin.
 */
final class CustomGuiBridge {

    /** Appelé sur le fil principal du serveur. */
    interface ButtonHandler {
        void onButton(UUID player, int guiId, int buttonId);
    }

    private final Plugin plugin;
    private final Object api;
    private final Method createCustomGui;
    private final Method getIEntity;
    private final Method showCustomGui;
    private final Method addTexturedRect;
    private final Method addTexturedButton;
    private final Method addLabel;
    private final Method setHoverText;
    private final Method entityUuid;
    private final Method guiId;
    private final Class<?> buttonEventClass;
    private final Field eventPlayer;
    private final Field eventGui;
    private final Field eventButtonId;

    private Object listenerList;
    private Object listener;
    private int busId;
    private boolean reportedFailure;

    private CustomGuiBridge(Plugin plugin, ClassLoader loader) throws ReflectiveOperationException {
        this.plugin = plugin;
        Class<?> npcApi = Class.forName("noppes.npcs.api.NpcAPI", true, loader);
        if (!(Boolean) npcApi.getMethod("IsAvailable").invoke(null)) {
            throw new IllegalStateException("NpcAPI.IsAvailable() = false");
        }
        api = npcApi.getMethod("Instance").invoke(null);

        Class<?> iPlayer = Class.forName("noppes.npcs.api.entity.IPlayer", true, loader);
        Class<?> iEntity = Class.forName("noppes.npcs.api.entity.IEntity", true, loader);
        Class<?> iGui = Class.forName("noppes.npcs.api.gui.ICustomGui", true, loader);
        Class<?> iComponent = Class.forName("noppes.npcs.api.gui.ICustomGuiComponent", true, loader);

        createCustomGui = npcApi.getMethod("createCustomGui", int.class, int.class, int.class, boolean.class);
        getIEntity = findSingleArgument(npcApi, "getIEntity");
        showCustomGui = iPlayer.getMethod("showCustomGui", iGui);
        addTexturedRect = iGui.getMethod("addTexturedRect",
                int.class, String.class, int.class, int.class, int.class, int.class, int.class, int.class);
        addTexturedButton = iGui.getMethod("addTexturedButton",
                int.class, String.class, int.class, int.class, int.class, int.class, String.class, int.class, int.class);
        addLabel = iGui.getMethod("addLabel",
                int.class, String.class, int.class, int.class, int.class, int.class, int.class);
        setHoverText = iComponent.getMethod("setHoverText", String[].class);
        entityUuid = iEntity.getMethod("getUUID");
        guiId = iGui.getMethod("getID");

        buttonEventClass = Class.forName("noppes.npcs.api.event.CustomGuiEvent$ButtonEvent", true, loader);
        eventPlayer = buttonEventClass.getField("player");
        eventGui = buttonEventClass.getField("gui");
        eventButtonId = buttonEventClass.getField("buttonId");
    }

    /** Null si Custom NPCs est absent ou incompatible (la raison est journalisée). */
    static CustomGuiBridge create(Plugin plugin, ButtonHandler handler) {
        ClassLoader loader = plugin.getClass().getClassLoader();
        try {
            CustomGuiBridge bridge = new CustomGuiBridge(plugin, loader);
            bridge.listen(loader, handler);
            return bridge;
        } catch (ClassNotFoundException e) {
            plugin.getLogger().info("Custom NPCs introuvable : le terminal reste en menus coffre.");
        } catch (Throwable e) {
            plugin.getLogger().log(Level.WARNING, "Fenêtres Custom NPCs indisponibles, le terminal reste en menus coffre", e);
        }
        return null;
    }

    private static Method findSingleArgument(Class<?> type, String name) throws NoSuchMethodException {
        for (Method method : type.getMethods()) {
            if (method.getName().equals(name) && method.getParameterCount() == 1) {
                return method;
            }
        }
        throw new NoSuchMethodException(type.getName() + "." + name);
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private void listen(ClassLoader loader, ButtonHandler handler) throws ReflectiveOperationException {
        Object bus = api.getClass().getMethod("events").invoke(api);
        Field busField = findField(bus.getClass(), "busID");
        busField.setAccessible(true);
        busId = busField.getInt(bus);

        // Une instance factice donne accès à la liste d'écouteurs du type (créée par Forge au chargement).
        Constructor<?> constructor = buttonEventClass.getConstructors()[0];
        Object probe = constructor.newInstance(null, null, -1);
        listenerList = buttonEventClass.getMethod("getListenerList").invoke(probe);

        Class<?> listenerType = Class.forName("net.minecraftforge.fml.common.eventhandler.IEventListener", true, loader);
        Class<? extends Enum> priorityType = (Class<? extends Enum>) Class.forName(
                "net.minecraftforge.fml.common.eventhandler.EventPriority", true, loader);
        listener = Proxy.newProxyInstance(listenerType.getClassLoader(), new Class<?>[] {listenerType},
                (proxy, method, args) -> {
                    switch (method.getName()) {
                        case "invoke":
                            if (args != null && args.length == 1 && buttonEventClass.isInstance(args[0])) {
                                dispatch(args[0], handler);
                            }
                            return null;
                        case "hashCode":
                            return System.identityHashCode(proxy);
                        case "equals":
                            return args != null && proxy == args[0];
                        case "toString":
                            return "RedLakes terminal";
                        default:
                            return null;
                    }
                });
        listenerList.getClass().getMethod("register", int.class, priorityType, listenerType)
                .invoke(listenerList, busId, Enum.valueOf(priorityType, "NORMAL"), listener);
    }

    private static Field findField(Class<?> type, String name) throws NoSuchFieldException {
        for (Class<?> c = type; c != null; c = c.getSuperclass()) {
            try {
                return c.getDeclaredField(name);
            } catch (NoSuchFieldException ignored) {
                // classe parente
            }
        }
        throw new NoSuchFieldException(type.getName() + "." + name);
    }

    /** Fil du réseau ou fil principal selon le mod : on repasse toujours par le fil principal. */
    private void dispatch(Object event, ButtonHandler handler) {
        try {
            UUID player = UUID.fromString((String) entityUuid.invoke(eventPlayer.get(event)));
            int gui = (Integer) guiId.invoke(eventGui.get(event));
            int button = eventButtonId.getInt(event);
            Bukkit.getScheduler().runTask(plugin, () -> handler.onButton(player, gui, button));
        } catch (Throwable e) {
            if (!reportedFailure) {
                reportedFailure = true;
                plugin.getLogger().log(Level.WARNING, "Clic de fenêtre illisible", e);
            }
        }
    }

    /** À l'arrêt du plugin : sinon le mod garderait un écouteur vers un plugin déchargé. */
    void close() {
        if (listenerList == null || listener == null) {
            return;
        }
        try {
            for (Method method : listenerList.getClass().getMethods()) {
                if (method.getName().equals("unregister") && method.getParameterCount() == 2) {
                    method.invoke(listenerList, busId, listener);
                    break;
                }
            }
        } catch (Throwable e) {
            plugin.getLogger().log(Level.WARNING, "Désinscription des fenêtres Custom NPCs impossible", e);
        }
        listener = null;
    }

    /** Affiche la fenêtre ; false si le mod a refusé (le joueur garde alors le menu coffre). */
    boolean show(Player player, Window<?> window, int id) {
        try {
            Object handle = player.getClass().getMethod("getHandle").invoke(player);
            Object iPlayer = getIEntity.invoke(api, handle);
            Object gui = createCustomGui.invoke(api, id, window.width, window.height, false);
            int componentId = 0;
            for (Window.Part part : window.parts()) {
                if (part instanceof Window.Image) {
                    Window.Image image = (Window.Image) part;
                    addTexturedRect.invoke(gui, componentId, image.texture, image.x, image.y,
                            image.width, image.height, image.u, image.v);
                } else if (part instanceof Window.Button) {
                    Window.Button<?> button = (Window.Button<?>) part;
                    Object component = addTexturedButton.invoke(gui, componentId, "", button.x, button.y,
                            button.width, button.height, button.texture, button.u, button.v);
                    if (!button.hover.isEmpty()) {
                        setHoverText.invoke(component, (Object) toArray(button.hover));
                    }
                } else if (part instanceof Window.Text) {
                    Window.Text text = (Window.Text) part;
                    addLabel.invoke(gui, componentId, text.text, text.x, text.y, text.width, text.height, text.color);
                }
                componentId++;
            }
            showCustomGui.invoke(iPlayer, gui);
            return true;
        } catch (Throwable e) {
            if (!reportedFailure) {
                reportedFailure = true;
                plugin.getLogger().log(Level.WARNING, "Ouverture d'une fenêtre Custom NPCs impossible", e);
            }
            return false;
        }
    }

    private static String[] toArray(Collection<String> lines) {
        return lines.toArray(new String[0]);
    }
}
