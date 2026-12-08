import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreateJalurSeleksiDto {
  @ApiProperty({ example: 'REGULER-2026' })
  @IsString()
  @MinLength(3)
  kodeJalur: string;

  @ApiProperty({ example: 'Jalur Reguler (Tes Minat & Bakat Kejuruan)' })
  @IsString()
  @MinLength(3)
  namaJalur: string;

  @ApiProperty({ example: '2026/2027' })
  @IsString()
  @MinLength(4)
  tahunAkademik: string;

  @ApiProperty({ example: 250000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'Biaya pendaftaran tidak boleh negatif.' })
  biayaPendaftaran: number;

  @ApiProperty({ example: '2026-11-01T00:00:00.000Z' })
  @IsDateString()
  tanggalBuka: string;

  @ApiProperty({ example: '2027-06-30T23:59:59.000Z' })
  @IsDateString()
  tanggalTutup: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isAktif?: boolean;
}

export class UpdateJalurSeleksiDto extends PartialType(CreateJalurSeleksiDto) {}
