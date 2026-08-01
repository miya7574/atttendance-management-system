import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { JwtPayload } from 'jsonwebtoken';
import { AuthRepository } from './auth.repository';
import type { AuthenticatedRequest } from './auth-user';
import { IS_PUBLIC_KEY } from './public.decorator';
import { SupabaseJwtService } from './supabase-jwt.service';

@Injectable()
export class SupabaseJwtGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
    private readonly jwtService: SupabaseJwtService,
    private readonly authRepository: AuthRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const payload = await this.getPayload(request);
    const supabaseUserId = payload.sub;
    if (!supabaseUserId) {
      throw new UnauthorizedException('The access token does not identify a user.');
    }

    const profile = await this.authRepository.findActiveProfileBySupabaseUserId(supabaseUserId);
    if (!profile?.employee || !profile.employee.isActive || profile.employee.deletedAt) {
      throw new UnauthorizedException('The authenticated user is not an active employee.');
    }

    request.user = {
      userProfileId: profile.id,
      supabaseUserId: profile.supabaseUserId,
      employeeId: profile.employee.id,
      email: profile.email,
      role: profile.role,
    };
    return true;
  }

  private async getPayload(request: AuthenticatedRequest): Promise<JwtPayload> {
    const testSubject = request.header('x-test-supabase-user-id');
    if (this.configService.get<string>('NODE_ENV') === 'test' && testSubject) {
      return { sub: testSubject };
    }

    const authorization = request.header('authorization');
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('A Bearer access token is required.');
    }

    return this.jwtService.verifyAccessToken(authorization.slice('Bearer '.length));
  }
}
