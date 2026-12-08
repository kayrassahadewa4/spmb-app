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
  CreatePendaftaranDto,
  DaftarUlangActionDto,
  FilterPendaftaranDto,
  UpdateKelulusanDto,
  UpdateProdiPendaftaranDto,
  VerifyDaftarUlangDto,
  VerifyPendaftaranDto,
} from './dto/pendaftaran.dto';
import { PendaftaranService } from './pendaftaran.service';

@ApiTags('Pendaftaran')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pendaftaran')
export class PendaftaranController {
  constructor(private readonly pendaftaranService: PendaftaranService) {}

  @Roles(Role.PENDAFTAR)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePendaftaranDto,
  ) {
    return this.pendaftaranService.create(user.id, dto);
  }

  @Roles(Role.PENDAFTAR)
  @Get('my')
  findMine(@CurrentUser() user: AuthUser) {
    return this.pendaftaranService.findMine(user.id);
  }

  @Roles(Role.ADMIN)
  @Get()
  findAllAdmin(@Query() filter: FilterPendaftaranDto) {
    return this.pendaftaranService.findAllAdmin(filter);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pendaftaranService.findOneForUser(id, user);
  }

  @Roles(Role.PENDAFTAR)
  @Patch(':id/prodi')
  updateProdi(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProdiPendaftaranDto,
  ) {
    return this.pendaftaranService.updateProdi(id, user.id, dto);
  }

  @Roles(Role.PENDAFTAR)
  @Post(':id/submit')
  submit(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pendaftaranService.submitPendaftaran(id, user.id);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/verifikasi')
  verify(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthUser,
    @Body() dto: VerifyPendaftaranDto,
  ) {
    return this.pendaftaranService.verifyByAdmin(id, admin.id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/kelulusan')
  updateKelulusan(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthUser,
    @Body() dto: UpdateKelulusanDto,
  ) {
    return this.pendaftaranService.updateKelulusan(id, admin.id, dto);
  }

  @Roles(Role.PENDAFTAR)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', createUploadMulterOptions('daftar-ulang')),
  )
  @Post(':id/daftar-ulang')
  submitDaftarUlang(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: DaftarUlangActionDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.pendaftaranService.submitDaftarUlang(id, user.id, dto, file);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/daftar-ulang/verifikasi')
  verifyDaftarUlang(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: AuthUser,
    @Body() dto: VerifyDaftarUlangDto,
  ) {
    return this.pendaftaranService.verifyDaftarUlang(id, admin.id, dto);
  }
}
