import { IsString, IsUUID, Matches } from 'class-validator';

export class MinecraftLinkCodeDto {
  @IsUUID()
  minecraftUuid!: string;

  @IsString()
  @Matches(/^[A-Za-z0-9_]{1,16}$/)
  minecraftUsername!: string;
}
