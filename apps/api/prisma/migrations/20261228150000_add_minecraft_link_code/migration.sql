-- Codes de liaison du compte Minecraft (demandés en jeu, saisis sur le site)
CREATE TABLE "MinecraftLinkCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "minecraftUuid" TEXT NOT NULL,
    "minecraftUsername" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MinecraftLinkCode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MinecraftLinkCode_code_key" ON "MinecraftLinkCode"("code");
CREATE UNIQUE INDEX "MinecraftLinkCode_minecraftUuid_key" ON "MinecraftLinkCode"("minecraftUuid");
