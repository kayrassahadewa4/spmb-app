import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { BerkasModule } from './berkas/berkas.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { JalurSeleksiModule } from './jalur-seleksi/jalur-seleksi.module';
import { NilaiSeleksiModule } from './nilai-seleksi/nilai-seleksi.module';
import { PembayaranModule } from './pembayaran/pembayaran.module';
import { PendaftarModule } from './pendaftar/pendaftar.module';
import { PendaftaranModule } from './pendaftaran/pendaftaran.module';
import { PersyaratanModule } from './persyaratan/persyaratan.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProgramStudiModule } from './program-studi/program-studi.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    PendaftarModule,
    JalurSeleksiModule,
    ProgramStudiModule,
    PendaftaranModule,
    PersyaratanModule,
    BerkasModule,
    PembayaranModule,
    NilaiSeleksiModule,
    DashboardModule,
  ],
})
export class AppModule {}
