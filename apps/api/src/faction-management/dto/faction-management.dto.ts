import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

/** Fiche publique de la faction, telle que son chef ou ses adjoints peuvent la modifier. */
export class UpdateFactionProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  tagline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  history?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  objectives?: string[];
}

export class UpdateFactionDeputiesDto {
  /** Comptes (User.id) des adjoints ; chacun doit avoir un personnage dans la faction. */
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsString({ each: true })
  deputyIds!: string[];
}

/** Ce qu'un responsable de faction peut changer sur un grade : sa place et son retrait. */
export class FactionGradeChangeDto {
  @IsString()
  id!: string;

  @IsISO8601()
  updatedAt!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  archived?: boolean;
}

export class UpdateFactionHierarchyDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => FactionGradeChangeDto)
  changes!: FactionGradeChangeDto[];
}

export class AssignMemberGradeDto {
  @IsString()
  gradeId!: string;
}
