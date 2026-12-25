import { Module } from '@nestjs/common';
import { DiscountController } from './discount.controller.js';
import { DiscountService } from './discount.service.js';
import { DiscountRepository } from './discount.repository.js';

@Module({
  controllers: [DiscountController],
  providers: [DiscountService, DiscountRepository],
  exports: [DiscountService, DiscountRepository],
})
export class DiscountsModule {}
