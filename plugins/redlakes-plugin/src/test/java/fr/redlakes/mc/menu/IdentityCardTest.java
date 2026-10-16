package fr.redlakes.mc.menu;

import fr.redlakes.mc.player.MinecraftSession;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Carte d'identité en jeu : mêmes règles que la carte du site. */
class IdentityCardTest {

    private static final UUID DELLIOSS = UUID.fromString("f5bdabac-344d-4616-9259-aa08d36d0eeb");

    private static MinecraftSession session(String factionSlug, int clearance) {
        MinecraftSession session = new MinecraftSession();
        session.hasCharacter = true;
        session.rpFirstName = "Adams";
        session.rpLastName = "Wolf";
        session.grade = new MinecraftSession.Grade();
        session.grade.name = "Président du Conseil";
        session.grade.clearanceLevel = clearance;
        session.faction = new MinecraftSession.Faction();
        session.faction.slug = factionSlug;
        session.faction.name = "Faction " + factionSlug;
        return session;
    }

    private static List<String> labels(MinecraftSession session) {
        return IdentityCard.fields(session, DELLIOSS).stream().map(f -> f.label).collect(Collectors.toList());
    }

    @Test
    void matriculeIsTheLastSixCharactersOfTheUuidLikeOnTheSite() {
        assertEquals("6D0EEB", IdentityCard.matricule(DELLIOSS));
    }

    @Test
    void foundationCardIsAnAccessCardWithClearance() {
        MinecraftSession foundation = session("fondation", 5);

        assertEquals("Fondation SCP — Carte d'accès — Site-12", IdentityCard.title(foundation));
        assertEquals("Adams Wolf", IdentityCard.name(foundation));
        assertTrue(labels(foundation).contains("Habilitation"));
        assertEquals("Niveau 5", IdentityCard.fields(foundation, DELLIOSS).stream()
                .filter(f -> f.label.equals("Habilitation")).findFirst().get().value);
    }

    @Test
    void cityCardNeverShowsAClearance() {
        MinecraftSession police = session("police", 1);

        assertEquals("Ville de Redlakes — Carte d'identité", IdentityCard.title(police));
        assertFalse(labels(police).contains("Habilitation"));
        assertTrue(labels(police).contains("Matricule"));
    }

    @Test
    void otherFactionsGetAMemberCardWithClearance() {
        MinecraftSession goc = session("goc", 3);

        assertEquals("Faction goc — Carte de membre", IdentityCard.title(goc));
        assertTrue(labels(goc).contains("Habilitation"));
    }

    @Test
    void missingFieldsAreLeftOutInsteadOfShowingBlanks() {
        MinecraftSession bare = session("fondation", 2);
        bare.department = new MinecraftSession.Department();
        bare.department.name = "  ";

        assertEquals(java.util.Arrays.asList("Grade", "Habilitation", "Matricule"), labels(bare));
    }
}
