import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
import { BerkasService } from './berkas.service';
import { UploadBerkasDto, ValidateBerkasDto } from './dto/berkas.dto';

@ApiTags('Berkas Pendaftar')
@Controller('berkas')
export class BerkasController {
  constructor(private readonly berkasService: BerkasService) {}

  @Get('jenis')
  getJenisBerkas() {
    return this.berkasService.getJenisBerkasList();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PENDAFTAR)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', createUploadMulterOptions('berkas')))
  @Post('upload/:pendaftaranId')
  upload(
    @Param('pendaftaranId', ParseIntPipe) pendaftaranId: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: UploadBerkasDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.berkasService.uploadBerkas(
      pendaftaranId,
      user.id,
      dto.jenisBerkas,
      file,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id/validasi')
  validate(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthUser,
    @Body() dto: ValidateBerkasDto,
  ) {
    return this.berkasService.validateBerkas(id, admin.id, dto);
  }
}
