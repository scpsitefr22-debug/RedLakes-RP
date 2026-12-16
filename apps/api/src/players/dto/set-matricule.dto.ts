import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

/** Matricule saisi par le staff : majuscules, chiffres et tirets (ex. S12-0451). */
export class SetMatriculeDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @Matches(/^[A-Z0-9][A-Z0-9-]{2,19}$/, {
    message: 'Matricule invalide : 3 à 20 caractères, lettres, chiffres et tirets (ex. S12-0451).',
  })
  matricule!: string;
}
