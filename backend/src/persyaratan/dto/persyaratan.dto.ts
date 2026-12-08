import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class CreatePersyaratanDto {
  @ApiProperty({ example: 'AKTA_KELAHIRAN' })
  @IsString()
  @MinLength(2)
  kode: string;

  @ApiProperty({ example: 'Akta Kelahiran Asli' })
  @IsString()
  @MinLength(3)
  nama: string;

  @ApiProperty({ example: 'Scan akta kelahiran resmi yang terbaca jelas.' })
  @IsString()
  @MinLength(3)
  deskripsi: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  wajib?: boolean;

  @ApiProperty({ example: 'pdf,jpg,jpeg,png', required: false })
  @IsOptional()
  @IsString()
  formatDiizinkan?: string;

  @ApiProperty({ example: 2048, description: 'Ukuran maksimal dalam Kilobyte (KB)', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(10240)
  ukuranMaksimalKb?: number;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  urutan?: number;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isAktif?: boolean;
}

export class UpdatePersyaratanDto extends PartialType(CreatePersyaratanDto) {}
