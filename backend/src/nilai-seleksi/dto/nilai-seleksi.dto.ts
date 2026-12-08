import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class UpsertNilaiSeleksiDto {
  @ApiProperty({ example: 88.5 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  nilaiRapor: number;

  @ApiProperty({ example: 84.0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  nilaiUjianCbt: number;

  @ApiProperty({ example: 90.0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  nilaiWawancara: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  catatanPenguji?: string;
}

export class FilterNilaiDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  prodiId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  jalurId?: number;

  @IsOptional()
  @IsString()
  search?: string;
}

export class BatchKelulusanDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  prodiId: number;

  @ApiProperty({ required: false, example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cadanganLimit?: number;
}

export class PromosiCadanganDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  prodiId: number;
}
