import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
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
import {
  BatchKelulusanDto,
  FilterNilaiDto,
  PromosiCadanganDto,
  UpsertNilaiSeleksiDto,
} from './dto/nilai-seleksi.dto';
import { NilaiSeleksiService } from './nilai-seleksi.service';

@ApiTags('Nilai Seleksi')
@Controller('nilai-seleksi')
export class NilaiSeleksiController {
  constructor(private readonly nilaiService: NilaiSeleksiService) {}

  @Get('bobot')
  getBobot() {
    return this.nilaiService.getBobot();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAllForGrading(@Query() filter: FilterNilaiDto) {
    return this.nilaiService.findAllForGrading(filter);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put(':pendaftaranId')
  upsertNilai(
    @Param('pendaftaranId', ParseIntPipe) pendaftaranId: number,
    @Body() dto: UpsertNilaiSeleksiDto,
  ) {
    return this.nilaiService.upsertNilai(pendaftaranId, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('batch-kelulusan')
  batchAutoRank(
    @CurrentUser() admin: AuthUser,
    @Body() dto: BatchKelulusanDto,
  ) {
    return this.nilaiService.batchAutoRankKelulusan(admin.id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('promosi-cadangan')
  promosiCadangan(
    @CurrentUser() admin: AuthUser,
    @Body() dto: PromosiCadanganDto,
  ) {
    return this.nilaiService.promosiCadangan(admin.id, dto);
  }
}
