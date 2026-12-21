import { SiteIntro } from "@/components/home/SiteIntro";
import { HomeHero } from "@/components/home/HomeHero";
import {
  PresentationSection,
  SiteEnImagesSection,
  RegistreSection,
  OrganisationsSection,
} from "@/components/home/HomeSections";
import { TransmissionsPreview } from "@/components/home/TransmissionsPreview";
import { ActualitesSection } from "@/components/home/ActualitesSection";

/**
 * Accueil mis en page comme un document de la Fondation : sections
 * numérotées, filets, données réelles. Les candidatures se font en jeu,
 * donc aucun formulaire ni appel à « postuler » ici.
 */
export default function HomePage() {
  return (
    <SiteIntro>
      <HomeHero />
      <PresentationSection />
      <SiteEnImagesSection />
      <RegistreSection />
      <OrganisationsSection />
      <TransmissionsPreview />
      <ActualitesSection />
    </SiteIntro>
  );
}
