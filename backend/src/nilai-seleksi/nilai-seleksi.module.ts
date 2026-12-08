import { Module } from '@nestjs/common';
import { NilaiSeleksiController } from './nilai-seleksi.controller';
import { NilaiSeleksiService } from './nilai-seleksi.service';

@Module({
  controllers: [NilaiSeleksiController],
  providers: [NilaiSeleksiService],
  exports: [NilaiSeleksiService],
})
export class NilaiSeleksiModule {}
