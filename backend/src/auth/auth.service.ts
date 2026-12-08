import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import {
  ChangePasswordDto,
  CreateUserDto,
  LoginDto,
  RegisterDto,
  UpdateUserStatusDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('Email sudah terdaftar. Silakan masuk.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        role: Role.PENDAFTAR,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    const token = await this.signToken(user.id, user.email, user.role);
    return {
      accessToken: token,
      user: {
        ...user,
        pendaftar: null,
      },
    };
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        pendaftar: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Email atau kata sandi tidak sesuai.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Akun Anda sedang dinonaktifkan oleh administrator.',
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau kata sandi tidak sesuai.');
    }

    const token = await this.signToken(user.id, user.email, user.role);
    const { password: _password, ...safeUser } = user;

    return {
      accessToken: token,
      user: safeUser,
    };
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        pendaftar: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Akun Anda sedang dinonaktifkan oleh administrator.',
      );
    }

    return user;
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    const matches = await bcrypt.compare(dto.currentPassword, user.password);
    if (!matches) {
      throw new BadRequestException('Kata sandi saat ini tidak sesuai.');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Kata sandi berhasil diperbarui.' };
  }

  async listUsers(role?: Role, search?: string) {
    return this.prisma.user.findMany({
      where: {
        ...(role ? { role } : {}),
        ...(search
          ? {
              OR: [
                { email: { contains: search, mode: 'insensitive' } },
                {
                  pendaftar: {
                    namaLengkap: { contains: search, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        pendaftar: {
          select: {
            id: true,
            namaLengkap: true,
            nisn: true,
            asalSekolah: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createUserByAdmin(dto: CreateUserDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('Email sudah digunakan akun lain.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        role: dto.role,
        isActive: dto.isActive ?? true,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async updateUserStatus(
    targetUserId: number,
    currentAdminId: number,
    dto: UpdateUserStatusDto,
  ) {
    if (targetUserId === currentAdminId && !dto.isActive) {
      throw new BadRequestException(
        'Anda tidak dapat menonaktifkan akun Anda sendiri.',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });
    if (!existing) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    return this.prisma.user.update({
      where: { id: targetUserId },
      data: { isActive: dto.isActive },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });
  }

  private async signToken(userId: number, email: string, role: Role): Promise<string> {
    return this.jwtService.signAsync({
      sub: userId,
      email,
      role,
    });
  }
}
