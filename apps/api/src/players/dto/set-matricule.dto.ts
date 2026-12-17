import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/**
 * Correction staff du numéro personnel de matricule (le NNNN de S12-CODE-NNNN).
 * Le numéro doit n'avoir jamais été émis : un matricule n'est jamais réattribué.
 */
export class SetMatriculeDto {
  @Type(() => Number)
  @IsInt({ message: 'Le numéro de matricule doit être un nombre entier.' })
  @Min(1, { message: 'Numéro de matricule : entre 1 et 9999.' })
  @Max(9999, { message: 'Numéro de matricule : entre 1 et 9999.' })
  numero!: number;
}
