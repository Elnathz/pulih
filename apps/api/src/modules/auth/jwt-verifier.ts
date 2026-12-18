import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';

export interface JwtVerificationConfig {
  issuer: string;
  audience: string;
  jwksUrl: URL;
}

export class JwtVerifier {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly config: JwtVerificationConfig) {
    this.jwks = createRemoteJWKSet(config.jwksUrl);
  }

  async verify(token: string): Promise<{ authUserId: string; expiresAt: Date }> {
    try {
      const { payload } = await jwtVerify(token, this.jwks, {
        algorithms: ['ES256', 'RS256'],
        issuer: this.config.issuer,
        audience: this.config.audience,
        requiredClaims: ['sub', 'exp'],
      });
      if (typeof payload.sub !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.sub)) {
        throw new UnauthorizedException();
      }
      if (typeof payload.exp !== 'number') {
        throw new UnauthorizedException();
      }
      return { authUserId: payload.sub, expiresAt: new Date(payload.exp * 1000) };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof errors.JWTExpired ||
        error instanceof errors.JWTClaimValidationFailed ||
        error instanceof errors.JWTInvalid ||
        error instanceof errors.JWSInvalid ||
        error instanceof errors.JWSSignatureVerificationFailed ||
        error instanceof errors.JOSEAlgNotAllowed ||
        error instanceof errors.JOSENotSupported ||
        error instanceof errors.JWKSNoMatchingKey
      ) {
        throw new UnauthorizedException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
