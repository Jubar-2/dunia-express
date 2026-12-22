import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { AuthService } from './auth.service.js';
import {
  DEFAULT_ACCESS_EXPIRES_MS,
  DEFAULT_REFRESH_EXPIRES_MS,
  getAccessCookieOptions,
  getCsrfCookieOptions,
  getRefreshCookieOptions,
  parseDurationMs,
} from './auth-cookie.util.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  private getAccessMaxAgeMs(): number {
    return parseDurationMs(
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN'),
      DEFAULT_ACCESS_EXPIRES_MS,
    );
  }

  private getRefreshMaxAgeMs(): number {
    return parseDurationMs(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN'),
      DEFAULT_REFRESH_EXPIRES_MS,
    );
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
    existingCsrfToken?: string,
  ): void {
    const isProd = this.isProduction();
    const accessMaxAge = this.getAccessMaxAgeMs();
    const refreshMaxAge = this.getRefreshMaxAgeMs();
    const csrfToken = existingCsrfToken || crypto.randomBytes(32).toString('hex');

    res.cookie(
      'accessToken',
      accessToken,
      getAccessCookieOptions(isProd, accessMaxAge),
    );
    res.cookie(
      'refreshToken',
      refreshToken,
      getRefreshCookieOptions(isProd, refreshMaxAge),
    );
    res.cookie(
      'csrfToken',
      csrfToken,
      getCsrfCookieOptions(isProd, refreshMaxAge),
    );
    res.setHeader('X-CSRF-Token', csrfToken);
  }

  private clearAuthCookies(res: Response): void {
    const isProd = this.isProduction();
    const { maxAge: _a, ...accessClearOpts } = getAccessCookieOptions(isProd);
    const { maxAge: _r, ...refreshClearOpts } = getRefreshCookieOptions(isProd);
    const { maxAge: _c, ...csrfClearOpts } = getCsrfCookieOptions(isProd);

    res.clearCookie('accessToken', accessClearOpts);
    res.clearCookie('refreshToken', refreshClearOpts);
    res.clearCookie('csrfToken', csrfClearOpts);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user account' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'User registered successfully',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Email already exists',
  })
  async register(
    @Body() dto: RegisterDto,
    @Ip() ip: string,
    @Req() req: Request,
  ) {
    const userAgent = req.headers['user-agent'];
    return this.authService.register(dto, {
      ipAddress: ip,
      userAgent,
    });
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({ summary: 'Authenticate user and set HttpOnly auth cookies' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Login successful. Tokens set in HttpOnly cookies.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid credentials or inactive user account',
  })
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'];

    const result = await this.authService.login(dto, {
      ipAddress: ip,
      userAgent,
    });

    this.setAuthCookies(res, result.access_token, result.refresh_token);

    return {
      user: result.user,
      expires_in: Math.floor(this.getAccessMaxAgeMs() / 1000),
    };
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiCookieAuth('refreshToken')
  @ApiOperation({
    summary: 'Rotate refresh token and reissue HttpOnly auth cookies',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Token rotated successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid, expired, or reused refresh token',
  })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Ip() ip: string,
  ) {
    const rawRefreshToken = req.cookies?.refreshToken;

    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token cookie is missing');
    }

    const userAgent = req.headers['user-agent'];
    const result = await this.authService.refresh(rawRefreshToken, {
      ipAddress: ip,
      userAgent,
    });

    const existingCsrf =
      typeof req.cookies?.csrfToken === 'string' && req.cookies.csrfToken
        ? req.cookies.csrfToken
        : undefined;

    this.setAuthCookies(
      res,
      result.access_token,
      result.refresh_token,
      existingCsrf,
    );

    return {
      expires_in: Math.floor(this.getAccessMaxAgeMs() / 1000),
    };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiCookieAuth('refreshToken')
  @ApiOperation({ summary: 'Logout and revoke current refresh session' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Logged out successfully',
  })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Ip() ip: string,
  ) {
    const rawRefreshToken = req.cookies?.refreshToken;
    const userAgent = req.headers['user-agent'];

    await this.authService.logout(rawRefreshToken, {
      ipAddress: ip,
      userAgent,
    });

    this.clearAuthCookies(res);

    return { message: 'Logged out successfully' };
  }

  @HttpCode(HttpStatus.OK)
  @Post('logout-all')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Revoke all active refresh sessions for the current user',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'All sessions revoked successfully',
  })
  async logoutAll(
    @CurrentUser('id') userId: string,
    @Res({ passthrough: true }) res: Response,
    @Ip() ip: string,
    @Req() req: Request,
  ) {
    const userAgent = req.headers['user-agent'];

    await this.authService.logoutAll(userId, {
      ipAddress: ip,
      userAgent,
    });

    this.clearAuthCookies(res);

    return { message: 'All active sessions have been revoked successfully' };
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get current authenticated user profile' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User profile retrieved successfully',
  })
  async getMe(
    @CurrentUser('id') userId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.authService.getMe(userId);
    const existingCsrf =
      typeof req.cookies?.csrfToken === 'string' && req.cookies.csrfToken
        ? req.cookies.csrfToken
        : crypto.randomBytes(32).toString('hex');

    if (!req.cookies?.csrfToken) {
      res.cookie(
        'csrfToken',
        existingCsrf,
        getCsrfCookieOptions(this.isProduction(), this.getRefreshMaxAgeMs()),
      );
    }
    res.setHeader('X-CSRF-Token', existingCsrf);

    return user;
  }
}
