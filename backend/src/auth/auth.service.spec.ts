import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwt = {
    signAsync: jest.fn().mockResolvedValue('signed-jwt-token'),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('menolak registrasi jika email sudah terdaftar', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 1, email: 'test@student.id' });

    await expect(
      service.register({ email: 'TEST@student.id', password: 'Password123!' }),
    ).rejects.toThrow(ConflictException);
  });

  it('mendaftarkan akun baru dengan role PENDAFTAR dan password ter-hash', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockImplementation(async ({ data }) => ({
      id: 10,
      email: data.email,
      role: data.role,
      isActive: data.isActive,
      createdAt: new Date(),
      _rawPassword: data.password,
    }));

    const result = await service.register({
      email: 'Calon@Student.ID ',
      password: 'Password123!',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.email).toBe('calon@student.id');
    expect(result.user.role).toBe(Role.PENDAFTAR);
    const createdArg = mockPrisma.user.create.mock.calls[0][0].data;
    expect(await bcrypt.compare('Password123!', createdArg.password)).toBe(true);
  });

  it('mencegah admin menonaktifkan akun dirinya sendiri', async () => {
    await expect(
      service.updateUserStatus(1, 1, { isActive: false }),
    ).rejects.toThrow(BadRequestException);
  });
});
