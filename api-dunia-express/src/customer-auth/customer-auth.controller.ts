import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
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
import {
  DEFAULT_ACCESS_EXPIRES_MS,
  DEFAULT_REFRESH_EXPIRES_MS,
  getAccessCookieOptions,
  getCsrfCookieOptions,
  getRefreshCookieOptions,
  parseDurationMs,
} from '../auth/auth-cookie.util.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { CustomerAuthService } from './customer-auth.service.js';
import { CustomerChangePasswordDto } from './dto/customer-change-password.dto.js';
import { CustomerForgotPasswordDto } from './dto/customer-forgot-password.dto.js';
import { CustomerLoginDto } from './dto/customer-login.dto.js';
import { CustomerRegisterDto } from './dto/customer-register.dto.js';
import { CustomerResetPasswordDto } from './dto/customer-reset-password.dto.js';
import { CustomerUpdateProfileDto } from './dto/customer-update-profile.dto.js';
import { CustomerAuthGuard } from './guards/customer-auth.guard.js';
import {
  CUSTOMER_ACCESS_COOKIE,
  CUSTOMER_REFRESH_COOKIE,
} from './strategies/customer-jwt.strategy.js';

@ApiTags('Customer Authentication')
@Public()
@Controller('customer-auth')
export class CustomerAuthController {
  constructor(
    private readonly customerAuthService: CustomerAuthService,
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

  private setCustomerAuthCookies(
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
      CUSTOMER_ACCESS_COOKIE,
      accessToken,
      getAccessCookieOptions(isProd, accessMaxAge),
    );
    res.cookie(CUSTOMER_REFRESH_COOKIE, refreshToken, {
      ...getRefreshCookieOptions(isProd, refreshMaxAge),
      path: '/api/customer-auth',
    });
    res.cookie(
      'csrfToken',
      csrfToken,
      getCsrfCookieOptions(isProd, refreshMaxAge),
    );
    res.setHeader('X-CSRF-Token', csrfToken);
  }

  private clearCustomerAuthCookies(res: Response): void {
    const isProd = this.isProduction();
    const { maxAge: _a, ...accessClearOpts } = getAccessCookieOptions(isProd);
    const { maxAge: _r, ...refreshClearOpts } = getRefreshCookieOptions(isProd);
    const { maxAge: _c, ...csrfClearOpts } = getCsrfCookieOptions(isProd);

    res.clearCookie(CUSTOMER_ACCESS_COOKIE, accessClearOpts);
    res.clearCookie(CUSTOMER_REFRESH_COOKIE, {
      ...refreshClearOpts,
      path: '/api/customer-auth',
    });
    res.clearCookie('csrfToken', csrfClearOpts);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new customer account' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Customer registered' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate email or phone' })
  async register(
    @Body() dto: CustomerRegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.customerAuthService.register(dto);
    this.setCustomerAuthCookies(res, result.accessToken, result.refreshToken);
    return {
      customer: result.customer,
      expires_in: Math.floor(this.getAccessMaxAgeMs() / 1000),
    };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate customer and set HttpOnly cookies' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login successful' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials' })
  async login(
    @Body() dto: CustomerLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.customerAuthService.login(dto);
    this.setCustomerAuthCookies(res, result.accessToken, result.refreshToken);
    return {
      customer: result.customer,
      expires_in: Math.floor(this.getAccessMaxAgeMs() / 1000),
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout customer and clear authentication cookies' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Logged out successfully' })
  async logout(@Res({ passthrough: true }) res: Response) {
    this.clearCustomerAuthCookies(res);
    return { message: 'Logged out successfully' };
  }

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth(CUSTOMER_REFRESH_COOKIE)
  @ApiOperation({ summary: 'Rotate customer refresh token and reissue cookies' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Token refreshed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid refresh token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = req.cookies?.[CUSTOMER_REFRESH_COOKIE];
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token cookie is missing');
    }

    const tokens = await this.customerAuthService.refresh(rawRefreshToken);
    const existingCsrf =
      typeof req.cookies?.csrfToken === 'string' && req.cookies.csrfToken
        ? req.cookies.csrfToken
        : undefined;

    this.setCustomerAuthCookies(
      res,
      tokens.accessToken,
      tokens.refreshToken,
      existingCsrf,
    );

    return {
      expires_in: Math.floor(this.getAccessMaxAgeMs() / 1000),
    };
  }

  @UseGuards(CustomerAuthGuard)
  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get current authenticated customer profile' })
  async getMe(@CurrentUser('id') customerId: string) {
    return this.customerAuthService.getMe(customerId);
  }

  @UseGuards(CustomerAuthGuard)
  @Patch('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update current authenticated customer profile' })
  async updateProfile(
    @CurrentUser('id') customerId: string,
    @Body() dto: CustomerUpdateProfileDto,
  ) {
    return this.customerAuthService.updateProfile(customerId, dto);
  }

  @UseGuards(CustomerAuthGuard)
  @Patch('change-password')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Change password for authenticated customer' })
  async changePassword(
    @CurrentUser('id') customerId: string,
    @Body() dto: CustomerChangePasswordDto,
  ) {
    return this.customerAuthService.changePassword(customerId, dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password recovery instructions' })
  async forgotPassword(@Body() dto: CustomerForgotPasswordDto) {
    return this.customerAuthService.forgotPassword(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset customer password using recovery token' })
  async resetPassword(@Body() dto: CustomerResetPasswordDto) {
    return this.customerAuthService.resetPassword(dto);
  }
}
