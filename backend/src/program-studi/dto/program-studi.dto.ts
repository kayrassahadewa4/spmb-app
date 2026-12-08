import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProgramStudiDto {
  @ApiProperty({ example: 'PPLG' })
  @IsString()
  @MinLength(2)
  kodeProdi: string;

  @ApiProperty({ example: 'Pengembangan Perangkat Lunak dan Gim' })
  @IsString()
  @MinLength(3)
  namaProdi: string;

  @ApiProperty({ example: 'SMK' })
  @IsString()
  @MinLength(2)
  jenjang: string;

  @ApiProperty({ example: 'Teknologi Informasi' })
  @IsString()
  @MinLength(3)
  fakultas: string;

  @ApiProperty({ example: 72 })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'Kuota jurusan SMK minimal 1.' })
  kuota: number;

  @ApiProperty({ required: false, example: 'Deskripsi lengkap jurusan...' })
  @IsOptional()
  @IsString()
  deskripsi?: string;

  @ApiProperty({ required: false, example: '/media/jurusan/pplg.png' })
  @IsOptional()
  @IsString()
  fotoUrl?: string;

  @ApiProperty({ required: false, example: '/media/video/pplg.mp4' })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiProperty({ required: false, example: 'teknologi, pemrograman, web, desain, digital' })
  @IsOptional()
  @IsString()
  kataKunciMinat?: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isAktif?: boolean;
}

export class UpdateProgramStudiDto extends PartialType(CreateProgramStudiDto) {}
