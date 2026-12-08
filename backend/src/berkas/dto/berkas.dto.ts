import { ApiProperty } from '@nestjs/swagger';
import { StatusValidasiBerkas } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

export class UploadBerkasDto {
  @ApiProperty({ example: 'PAS_FOTO', description: 'Kode persyaratan berkas dari database.' })
  @IsString()
  @MinLength(2, { message: 'Kode jenis berkas wajib diisi.' })
  jenisBerkas: string;
}

export class ValidateBerkasDto {
  @ApiProperty({ enum: StatusValidasiBerkas })
  @IsEnum(StatusValidasiBerkas)
  statusValidasi: StatusValidasiBerkas;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  keteranganTolak?: string;
}
