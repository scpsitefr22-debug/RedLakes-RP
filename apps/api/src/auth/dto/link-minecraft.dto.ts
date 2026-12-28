import { IsString, MaxLength } from 'class-validator';

export class LinkMinecraftDto {
  @IsString()
  @MaxLength(20)
  code!: string;
}
