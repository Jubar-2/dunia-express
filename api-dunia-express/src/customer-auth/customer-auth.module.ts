import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PasswordService } from '../common/security/password/password.service.js';
import { CustomerAuthController } from './customer-auth.controller.js';
import { CustomerAuthRepository } from './customer-auth.repository.js';
import { CustomerAuthService } from './customer-auth.service.js';
import { CustomerJwtStrategy } from './strategies/customer-jwt.strategy.js';

@Module({
  imports: [PassportModule, JwtModule.register({})],
  controllers: [CustomerAuthController],
  providers: [
    CustomerAuthService,
    CustomerAuthRepository,
    CustomerJwtStrategy,
    PasswordService,
  ],
  exports: [CustomerAuthService, CustomerAuthRepository],
})
export class CustomerAuthModule {}
