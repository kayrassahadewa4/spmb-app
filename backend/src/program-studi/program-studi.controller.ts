import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
import { createVideoUploadMulterOptions } from '../common/constants/spmb.constants';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  CreateProgramStudiDto,
  UpdateProgramStudiDto,
} from './dto/program-studi.dto';
import { ProgramStudiService } from './program-studi.service';

@ApiTags('Jurusan SMK (Program Studi)')
@Controller('program-studi')
export class ProgramStudiController {
  constructor(private readonly prodiService: ProgramStudiService) {}

  @Get('active')
  findActive() {
    return this.prodiService.findAllPublicActive();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAllAdmin() {
    return this.prodiService.findAllAdmin();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', createVideoUploadMulterOptions()))
  @Post('upload-video')
  uploadVideo(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File video wajib dipilih.');
    }
    return {
      videoUrl: `/uploads/video/${file.filename}`,
      filename: file.filename,
      size: file.size,
    };
  }

  @Get(':id')
  findOnePublicDetail(@Param('id', ParseIntPipe) id: number) {
    return this.prodiService.findOneDetailWithRecommendations(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateProgramStudiDto) {
    return this.prodiService.create(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProgramStudiDto,
  ) {
    return this.prodiService.update(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.prodiService.remove(id);
  }
}
