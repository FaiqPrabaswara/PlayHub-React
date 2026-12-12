import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ParseGameDto {
  @IsString({ message: 'Deskripsi harus berupa teks.' })
  @MinLength(3, { message: 'Deskripsi minimal 3 karakter.' })
  @MaxLength(500, { message: 'Deskripsi maksimal 500 karakter.' })
  @Matches(/\S[\s\S]+\S/u, { message: 'Isi deskripsi dengan minimal 3 karakter setelah spasi tepi dihapus.' })
  text: string;
}
