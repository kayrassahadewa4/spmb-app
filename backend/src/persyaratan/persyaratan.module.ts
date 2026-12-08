import { Module } from '@nestjs/common';
import { PersyaratanController } from './persyaratan.controller';
import { PersyaratanService } from './persyaratan.service';

@Module({
  controllers: [PersyaratanController],
  providers: [PersyaratanService],
  exports: [PersyaratanService],
})
export class PersyaratanModule {}
