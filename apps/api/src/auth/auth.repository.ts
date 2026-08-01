import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveProfileBySupabaseUserId(supabaseUserId: string) {
    return this.prisma.userProfile.findUnique({
      where: { supabaseUserId },
      select: {
        id: true,
        supabaseUserId: true,
        email: true,
        role: true,
        employee: {
          select: { id: true, isActive: true, deletedAt: true },
        },
      },
    });
  }
}
