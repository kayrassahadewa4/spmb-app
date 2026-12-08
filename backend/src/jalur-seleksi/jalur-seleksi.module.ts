import { Module } from '@nestjs/common';
import { JalurSeleksiController } from './jalur-seleksi.controller';
import { JalurSeleksiService } from './jalur-seleksi.service';

@Module({
  controllers: [JalurSeleksiController],
  providers: [JalurSeleksiService],
  exports: [JalurSeleksiService],
})
export class JalurSeleksiModule {}
