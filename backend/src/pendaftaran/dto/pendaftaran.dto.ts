import { ApiProperty } from '@nestjs/swagger';
import {
  StatusDaftarUlang,
  StatusKelulusan,
  StatusPendaftaran,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreatePendaftaranDto {
  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  jalurId?: number;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  prodiId?: number;

  @ApiProperty({ example: [1, 2], type: [Number], required: false })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal 1 jurusan.' })
  @ArrayMaxSize(2, { message: 'Pemilihan jurusan maksimal 2 jurusan.' })
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  prodiIds?: number[];
}

export class UpdateProdiPendaftaranDto {
  @ApiProperty({ example: 2, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  prodiId?: number;

  @ApiProperty({ example: [1, 2], type: [Number], required: false })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal 1 jurusan.' })
  @ArrayMaxSize(2, { message: 'Pemilihan jurusan maksimal 2 jurusan.' })
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  prodiIds?: number[];
}

export class VerifyPendaftaranDto {
  @ApiProperty({ enum: StatusPendaftaran })
  @IsEnum(StatusPendaftaran)
  statusPendaftaran: StatusPendaftaran;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  catatanVerifikator?: string;
}

export class UpdateKelulusanDto {
  @ApiProperty({ enum: StatusKelulusan })
  @IsEnum(StatusKelulusan)
  statusKelulusan: StatusKelulusan;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  catatanVerifikator?: string;
}

export class FilterPendaftaranDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  jalurId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  prodiId?: number;

  @IsOptional()
  @IsEnum(StatusPendaftaran)
  statusPendaftaran?: StatusPendaftaran;

  @IsOptional()
  @IsEnum(StatusKelulusan)
  statusKelulusan?: StatusKelulusan;

  @IsOptional()
  @IsString()
  search?: string;
}

export class DaftarUlangActionDto {
  @ApiProperty({ enum: ['KONFIRMASI', 'MUNDUR'] })
  @IsIn(['KONFIRMASI', 'MUNDUR'])
  aksi: 'KONFIRMASI' | 'MUNDUR';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  catatan?: string;
}

export class VerifyDaftarUlangDto {
  @ApiProperty({ enum: StatusDaftarUlang })
  @IsEnum(StatusDaftarUlang)
  statusDaftarUlang: StatusDaftarUlang;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  catatanDaftarUlang?: string;
}
