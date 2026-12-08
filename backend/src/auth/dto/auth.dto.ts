import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({ example: 'calon.siswa@siswa.smktunasmedia.sch.id' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email: string;

  @ApiProperty({ example: 'Rahasia123!' })
  @IsString()
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter.' })
  @Matches(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}$/, {
    message:
      'Kata sandi harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.',
  })
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'nadia.putri@siswa.smktunasmedia.sch.id' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email: string;

  @ApiProperty({ example: 'Pendaftar2026!' })
  @IsString()
  @MinLength(1, { message: 'Kata sandi wajib diisi.' })
  password: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword: string;

  @ApiProperty()
  @IsString()
  @MinLength(8, { message: 'Kata sandi baru minimal 8 karakter.' })
  @Matches(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}$/, {
    message:
      'Kata sandi baru harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.',
  })
  newPassword: string;
}

export class CreateUserDto {
  @ApiProperty({ example: 'panitia.baru@smktunasmedia.sch.id' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email: string;

  @ApiProperty({ example: 'AdminSpmb2026!' })
  @IsString()
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter.' })
  password: string;

  @ApiProperty({ enum: Role, default: Role.ADMIN })
  @IsEnum(Role)
  role: Role;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateUserStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive: boolean;
}
