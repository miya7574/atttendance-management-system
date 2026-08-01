import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { decode, verify, type JwtPayload, type VerifyOptions } from 'jsonwebtoken';
import jwksClient, { type JwksClient } from 'jwks-rsa';

interface JwtHeader {
  kid?: string;
}

@Injectable()
export class SupabaseJwtService {
  private readonly jwksClients = new Map<string, JwksClient>();

  constructor(private readonly configService: ConfigService) {}

  async verifyAccessToken(accessToken: string): Promise<JwtPayload> {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    if (!supabaseUrl) {
      throw new UnauthorizedException('Supabase authentication is not configured.');
    }

    const options: VerifyOptions = {
      algorithms: ['RS256', 'ES256', 'HS256'],
      audience: 'authenticated',
      issuer: `${supabaseUrl}/auth/v1`,
    };
    const jwtSecret = this.configService.get<string>('SUPABASE_JWT_SECRET');

    if (jwtSecret) {
      return this.toPayload(verify(accessToken, jwtSecret, options));
    }

    const decoded = decode(accessToken, { complete: true });
    const kid =
      decoded && typeof decoded !== 'string' ? (decoded.header as JwtHeader).kid : undefined;
    if (!kid) {
      throw new UnauthorizedException(
        'The access token does not contain a signing key identifier.',
      );
    }

    const client = this.getJwksClient(supabaseUrl);
    const signingKey = await client.getSigningKey(kid);
    return this.toPayload(verify(accessToken, signingKey.getPublicKey(), options));
  }

  private getJwksClient(supabaseUrl: string): JwksClient {
    const cached = this.jwksClients.get(supabaseUrl);
    if (cached) {
      return cached;
    }

    const client = jwksClient({
      cache: true,
      rateLimit: true,
      jwksUri: `${supabaseUrl}/auth/v1/.well-known/jwks.json`,
    });
    this.jwksClients.set(supabaseUrl, client);
    return client;
  }

  private toPayload(value: string | JwtPayload): JwtPayload {
    if (typeof value === 'string') {
      throw new UnauthorizedException('The access token payload must be an object.');
    }

    return value;
  }
}
