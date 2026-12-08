import { ApiProperty } from '@nestjs/swagger';
import { JenisKelamin } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class UpsertPendaftarDto {
  @ApiProperty({ example: '3273014502080001' })
  @IsString()
  @Length(16, 16, { message: 'NIK harus tepat 16 digit.' })
  @Matches(/^\d{16}$/, { message: 'NIK hanya boleh berisi angka 16 digit.' })
  nik: string;

  @ApiProperty({ example: '0084521901' })
  @IsString()
  @Length(10, 10, { message: 'NISN harus tepat 10 digit.' })
  @Matches(/^\d{10}$/, { message: 'NISN hanya boleh berisi angka 10 digit.' })
  nisn: string;

  @ApiProperty({ example: 'Nadia Putri Maharani' })
  @IsString()
  @MinLength(3, { message: 'Nama lengkap minimal 3 karakter.' })
  namaLengkap: string;

  @ApiProperty({ enum: JenisKelamin })
  @IsEnum(JenisKelamin, { message: 'Jenis kelamin tidak valid.' })
  jenisKelamin: JenisKelamin;

  @ApiProperty({ example: 'Depok' })
  @IsString()
  @MinLength(2, { message: 'Tempat lahir wajib diisi.' })
  tempatLahir: string;

  @ApiProperty({ example: '2011-02-15' })
  @IsDateString({}, { message: 'Format tanggal lahir harus YYYY-MM-DD.' })
  tanggalLahir: string;

  @ApiProperty({ example: 'Islam' })
  @IsString()
  @MinLength(2, { message: 'Agama wajib diisi.' })
  agama: string;

  @ApiProperty({ example: '081234567890' })
  @IsString()
  @Matches(/^(\+62|62|0)8[1-9][0-9]{6,11}$/, {
    message: 'Nomor HP harus format Indonesia yang valid (misal 081234567890).',
  })
  noHp: string;

  @ApiProperty({ example: 'Jl. Margonda Raya No. 14, Depok' })
  @IsString()
  @MinLength(10, { message: 'Alamat lengkap minimal 10 karakter.' })
  alamat: string;

  @ApiProperty({ example: 'SMPN 5 Depok' })
  @IsString()
  @MinLength(3, { message: 'Asal sekolah wajib diisi.' })
  asalSekolah: string;

  @ApiProperty({ example: 'Reguler / Umum' })
  @IsString()
  @MinLength(2, { message: 'Jurusan sekolah wajib diisi.' })
  jurusanSekolah: string;

  @ApiProperty({ example: 2026 })
  @Type(() => Number)
  @IsInt({ message: 'Tahun lulus harus berupa angka tahun.' })
  @Min(2015, { message: 'Tahun lulus minimal 2015.' })
  @Max(2030, { message: 'Tahun lulus maksimal 2030.' })
  tahunLulus: number;

  @ApiProperty({ example: 'Hendra Wijaya' })
  @IsString()
  @MinLength(2, { message: 'Nama ayah wajib diisi.' })
  namaAyah: string;

  @ApiProperty({ example: 'Ratna Sari' })
  @IsString()
  @MinLength(2, { message: 'Nama ibu wajib diisi.' })
  namaIbu: string;

  @ApiProperty({ example: 'Pegawai Negeri Sipil' })
  @IsString()
  @MinLength(2, { message: 'Pekerjaan orang tua wajib diisi.' })
  pekerjaanOrtu: string;
}
