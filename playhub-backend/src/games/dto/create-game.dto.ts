import {
  IsString,
  IsInt,
  Max,
  IsBoolean,
  IsNotEmpty,
  MinLength,
  Min,
} from 'class-validator';

export class CreateGameDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  nama: string;

  @IsString()
  @IsNotEmpty()
  genre: string;

  @IsString()
  @IsNotEmpty()
  platform: string;

  @IsString()
  @IsNotEmpty()
  developer: string;

  @IsInt()
  @Max(2147483647)
  @Min(1950)
  tahunRilis: number;

  @IsBoolean()
  sudahDimainkan: boolean;
}