import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UpsertPendaftarDto } from './dto/pendaftar.dto';
import { PendaftarService } from './pendaftar.service';

@ApiTags('Pendaftar (Biodata)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pendaftar')
export class PendaftarController {
  constructor(private readonly pendaftarService: PendaftarService) {}

  @Roles(Role.PENDAFTAR)
  @Get('me')
  getMyProfile(@CurrentUser() user: AuthUser) {
    return this.pendaftarService.getMyProfile(user.id);
  }

  @Roles(Role.PENDAFTAR)
  @Put('me')
  upsertMyProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertPendaftarDto,
  ) {
    return this.pendaftarService.upsertMyProfile(user.id, dto);
  }

  @Roles(Role.ADMIN)
  @Get()
  findAll(@Query('search') search?: string) {
    return this.pendaftarService.findAll(search);
  }

  @Roles(Role.ADMIN)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pendaftarService.findOne(id);
  }
}
