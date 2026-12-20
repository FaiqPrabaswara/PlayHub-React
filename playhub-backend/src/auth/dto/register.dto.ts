import { Transform } from 'class-transformer';
import { IsByteLength, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { LoginDto } from './login.dto.js';

export class RegisterDto extends LoginDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi.' })
  nama: string;

  @IsString()
  @MinLength(8, { message: 'Password minimal 8 karakter.' })
  @IsByteLength(0, 72, { message: 'Password maksimal 72 byte.' })
  declare password: string;
}
