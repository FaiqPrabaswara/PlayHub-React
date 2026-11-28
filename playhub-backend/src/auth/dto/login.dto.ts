import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail({}, { message: 'Masukkan alamat email yang valid.' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  password: string;
}
