package fr.redlakes.mc.menu;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Noms des objets de mods tels que Mohist les expose aux plugins. */
class ModIconsTest {

    @Test
    void modItemsGetMohistMaterialNames() {
        assertEquals("SCP_LEVEL5CARD", ModIcons.materialName("scp:level5card"));
        assertEquals("KENS_RP_IPHONEX", ModIcons.materialName("kens_rp:iphonex"));
        assertEquals("SCOOTYS_SCP_MOD_RADIO", ModIcons.materialName("scootys_scp_mod:radio"));
        // Nom déjà vérifié sur le vrai serveur pour les cadres photo.
        assertEquals("CFM_PHOTO_FRAME", ModIcons.materialName("cfm:photo_frame"));
    }

    @Test
    void accessCardFollowsTheClearanceLevel() {
        assertEquals("scp:level5card", ModIcons.accessCard(5));
        assertEquals("scp:level1card", ModIcons.accessCard(0));
        assertEquals("scp:level5card", ModIcons.accessCard(9));
    }
}
