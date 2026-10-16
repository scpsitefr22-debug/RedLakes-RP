package fr.redlakes.mc.chat;

import fr.redlakes.mc.player.MinecraftSession;

/**
 * Canaux de discussion (§18). Choisis depuis le terminal (accroupi + F) :
 * tant qu'un canal autre que GLOBAL est choisi, le chat normal y est envoyé,
 * sans commande à taper. Les commandes /l, /f… restent en secours.
 */
public enum ChatChannel {
    GLOBAL("Général", "Tout le serveur, avec ton identité RP"),
    LOCAL("Local", "Les personnes à moins de 30 blocs"),
    FACTION("Faction", "Les membres de ta faction"),
    DEPARTMENT("Département", "Les membres de ton département"),
    TEAM("Équipe", "Les membres de ton équipe"),
    OPERATION("Opération", "Les participants de ton opération en cours"),
    OOC("Hors-RP", "Tout le serveur, hors personnage"),
    STAFF("Staff", "L'équipe du serveur");

    public final String label;
    public final String description;

    ChatChannel(String label, String description) {
        this.label = label;
        this.description = description;
    }

    /**
     * Le canal a-t-il des destinataires pour ce personnage ? Lecture du cache
     * uniquement : un canal de faction sans faction, d'opération hors
     * opération… n'est pas proposé.
     */
    public boolean isAvailable(MinecraftSession session, boolean staff) {
        switch (this) {
            case GLOBAL:
            case OOC:
                return true;
            case STAFF:
                return staff;
            default:
                break;
        }
        if (session == null || !session.hasCharacter) {
            return false;
        }
        switch (this) {
            case LOCAL:
                return true;
            case FACTION:
                return session.faction != null && session.faction.id != null;
            case DEPARTMENT:
                return session.department != null && session.department.id != null;
            case TEAM:
                return session.team != null && session.team.id != null;
            case OPERATION:
                return session.eventAssignment != null && session.eventAssignment.eventId != null;
            default:
                return false;
        }
    }
}
