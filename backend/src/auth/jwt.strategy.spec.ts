import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
  };

  const mockConfig = {
    get: jest.fn().mockReturnValue('test-jwt-secret'),
  } as unknown as ConfigService;

  let strategy: JwtStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    strategy = new JwtStrategy(
      mockConfig,
      mockPrisma as unknown as PrismaService,
    );
  });

  it('mengizinkan sesi ADMIN maupun PENDAFTAR yang masih aktif', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 1,
      email: 'admin@smktunasmedia.sch.id',
      role: Role.ADMIN,
      isActive: true,
    });

    await expect(
      strategy.validate({
        sub: 1,
        email: 'admin@smktunasmedia.sch.id',
        role: Role.ADMIN,
      }),
    ).resolves.toEqual({
      id: 1,
      email: 'admin@smktunasmedia.sch.id',
      role: Role.ADMIN,
    });

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 2,
      email: 'nadia.putri@siswa.smktunasmedia.sch.id',
      role: Role.PENDAFTAR,
      isActive: true,
    });

    await expect(
      strategy.validate({
        sub: 2,
        email: 'nadia.putri@siswa.smktunasmedia.sch.id',
        role: Role.PENDAFTAR,
      }),
    ).resolves.toEqual({
      id: 2,
      email: 'nadia.putri@siswa.smktunasmedia.sch.id',
      role: Role.PENDAFTAR,
    });
  });

  it('menolak sesi jika user ID pada token sudah tidak ada (mis. pasca seed ulang)', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(
      strategy.validate({
        sub: 999,
        email: 'admin@smktunasmedia.sch.id',
        role: Role.ADMIN,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('menolak sesi jika akun ADMIN maupun PENDAFTAR berstatus nonaktif', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 1,
      email: 'panitia@smktunasmedia.sch.id',
      role: Role.ADMIN,
      isActive: false,
    });

    await expect(
      strategy.validate({
        sub: 1,
        email: 'panitia@smktunasmedia.sch.id',
        role: Role.ADMIN,
      }),
    ).rejects.toThrow('Akun Anda sedang dinonaktifkan oleh administrator.');

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 3,
      email: 'siti.aisyah@siswa.smktunasmedia.sch.id',
      role: Role.PENDAFTAR,
      isActive: false,
    });

    await expect(
      strategy.validate({
        sub: 3,
        email: 'siti.aisyah@siswa.smktunasmedia.sch.id',
        role: Role.PENDAFTAR,
      }),
    ).rejects.toThrow('Akun Anda sedang dinonaktifkan oleh administrator.');
  });
});
