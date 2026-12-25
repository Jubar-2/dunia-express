import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AbilitiesGuard } from '../casl/abilities/abilities.guard.js';
import { CheckAbilities } from '../casl/decorators/check-abilities.decorator.js';
import { Action } from '../casl/ability.factory.js';
import { CentralizedExceptionFilter } from '../common/filters/http-exception.filter.js';
import { ResponseTransformInterceptor } from '../common/interceptors/response-transform.interceptor.js';
import { DiscountService } from './discount.service.js';
import {
  CreateDiscountDto,
  QueryDiscountDto,
  UpdateDiscountDto,
} from './dto/index.js';

@ApiTags('Discounts')
@Controller(['api/discounts', 'discounts'])
@ApiBearerAuth('access-token')
@UseGuards(AbilitiesGuard)
@CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
@UseFilters(CentralizedExceptionFilter)
@UseInterceptors(ResponseTransformInterceptor)
export class DiscountController {
  constructor(private readonly discountService: DiscountService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'List discounts with search, status/type/method filters, and pagination',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Discounts retrieved' })
  async findAll(@Query() query?: QueryDiscountDto) {
    return this.discountService.findAll(query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get discount details by UUID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Discount retrieved' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Not found' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.discountService.findById(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create discount with rules, codes, targets, and eligibility' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Discount created' })
  async create(@Body() dto: CreateDiscountDto) {
    return this.discountService.create(dto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update discount and replace provided child records' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Discount updated' })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDiscountDto,
  ) {
    return this.discountService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete discount by UUID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Discount deleted' })
  async delete(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.discountService.delete(id);
  }
}
