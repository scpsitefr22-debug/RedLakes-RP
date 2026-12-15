import { siteConfig } from "@/config/site";

export const authErrorMessages: Record<string, { title: string; body: string }> = {
  discord_not_member: {
    title: "Serveur Discord requis",
    body:
      "Votre compte Discord n'est pas membre du serveur REDLAKES. " +
      "Rejoignez le Discord puis reessayez la connexion.",
  },
  discord_not_linked: {
    title: "Dossier non rattache",
    body:
      "Votre identite Discord n'est pas liee a un dossier Site-12. " +
      "Connectez-vous sur le serveur Minecraft, puis utilisez /link sur Discord " +
      "avec le code genere depuis votre tableau de bord (apres une premiere connexion technique).",
  },
  discord_not_configured: {
    title: "Protocole Discord inactif",
    body:
      "L'authentification Discord n'est pas configuree sur l'API. " +
      "Renseignez DISCORD_CLIENT_ID et DISCORD_CLIENT_SECRET dans apps/api/.env.",
  },
  discord_oauth_denied: {
    title: "Acces refuse",
    body: "Vous avez annule l'autorisation Discord. La Fondation n'a pas pu verifier votre identite.",
  },
  discord_oauth_failed: {
    title: "Echec de verification",
    body:
      "La liaison avec Discord a echoue. Reessayez ou contactez le personnel technique.",
  },
  discord_session_required: {
    title: "Connexion requise",
    body:
      "On ne se connecte pas avec Discord. Connectez-vous d'abord avec votre " +
      "pseudo et votre mot de passe, puis liez Discord depuis votre espace.",
  },
  discord_already_linked: {
    title: "Discord deja lie a un autre compte",
    body:
      "Cette identite Discord est deja liee a un autre compte REDLAKES. " +
      "Connectez-vous avec ce compte-la, ou delie Discord depuis son tableau de bord d'abord.",
  },
};

export function isDiscordLoginEnabled(): boolean {
  return siteConfig.discordOAuthEnabled;
}
