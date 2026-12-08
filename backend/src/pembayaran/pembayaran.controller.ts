import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { createUploadMulterOptions } from '../common/constants/spmb.constants';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ConfirmEPaymentDto,
  FilterPembayaranDto,
  UploadBuktiBayarDto,
  VerifyPembayaranDto,
} from './dto/pembayaran.dto';
import { PembayaranService } from './pembayaran.service';

@ApiTags('Pembayaran')
@Controller('pembayaran')
export class PembayaranController {
  constructor(private readonly pembayaranService: PembayaranService) {}

  @Get('metode')
  getMetodeList() {
    return this.pembayaranService.getMetodeList();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @Get('my')
  findMine(@CurrentUser() user: AuthUser) {
    return this.pembayaranService.findMine(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @Post(':id/mulai')
  startEPayment(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: ConfirmEPaymentDto,
  ) {
    return this.pembayaranService.startEPaymentSession(id, user.id, dto.metodePembayaran);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @Post(':id/konfirmasi')
  confirmEPayment(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: ConfirmEPaymentDto,
  ) {
    return this.pembayaranService.confirmEPayment(id, user.id, dto.metodePembayaran);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @Post(':id/timeout')
  markTimeout(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pembayaranService.markTimeoutGagal(id, user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @Post(':id/reset-timer')
  resetTimer(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pembayaranService.resetEPaymentTimer(id, user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', createUploadMulterOptions('pembayaran')),
  )
  @Post(':id/upload-bukti')
  uploadBukti(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: UploadBuktiBayarDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.pembayaranService.uploadBuktiBayar(
      id,
      user.id,
      dto.metodePembayaran,
      file,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAllAdmin(@Query() filter: FilterPembayaranDto) {
    return this.pembayaranService.findAllAdmin(filter);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id/verifikasi')
  verify(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifyPembayaranDto,
  ) {
    return this.pembayaranService.verifyByAdmin(id, dto);
  }
}
