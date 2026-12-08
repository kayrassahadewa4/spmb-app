import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(
    err: unknown,
    user: TUser,
    info?: { name?: string },
  ): TUser {
    if (err) {
      throw err;
    }
    if (!user) {
      throw new UnauthorizedException(
        info?.name === 'TokenExpiredError'
          ? 'Sesi login telah berakhir (kedaluwarsa). Silakan masuk kembali.'
          : 'Sesi login tidak valid atau belum masuk. Silakan masuk kembali.',
      );
    }
    return user;
  }
}
