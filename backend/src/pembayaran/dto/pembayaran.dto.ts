import { ApiProperty } from '@nestjs/swagger';
import { StatusBayar } from '@prisma/client';
import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { METODE_PEMBAYARAN_LIST } from '../../common/constants/spmb.constants';

const ALLOWED_METHODS = METODE_PEMBAYARAN_LIST.map((m) => m.kode);

export class UploadBuktiBayarDto {
  @ApiProperty({ enum: ALLOWED_METHODS })
  @IsString()
  @IsIn(ALLOWED_METHODS, { message: 'Metode pembayaran tidak valid.' })
  metodePembayaran: string;
}

export class ConfirmEPaymentDto {
  @ApiProperty({ enum: ALLOWED_METHODS, required: false })
  @IsOptional()
  @IsString()
  @IsIn(ALLOWED_METHODS, { message: 'Metode pembayaran tidak valid.' })
  metodePembayaran?: string;
}

export class VerifyPembayaranDto {
  @ApiProperty({ enum: [StatusBayar.LUNAS, StatusBayar.DITOLAK, StatusBayar.GAGAL] })
  @IsEnum(StatusBayar)
  statusBayar: StatusBayar;
}

export class FilterPembayaranDto {
  @IsOptional()
  @IsEnum(StatusBayar)
  statusBayar?: StatusBayar;

  @IsOptional()
  @IsString()
  search?: string;
}
