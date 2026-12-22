import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AccessTokenGuard } from '../common/guards/access-token.guard.js';
import { CentralizedExceptionFilter } from '../common/filters/http-exception.filter.js';
import { ResponseTransformInterceptor } from '../common/interceptors/response-transform.interceptor.js';
import { ConditionsService } from './conditions.service.js';

@ApiTags('Conditions')
@Controller(['conditions', 'api/conditions'])
@UseFilters(CentralizedExceptionFilter)
@UseInterceptors(ResponseTransformInterceptor)
export class ConditionsController {
  constructor(private readonly conditionsService: ConditionsService) {}

  @Get('attributes-operators')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(AccessTokenGuard)
  @ApiOperation({
    summary: 'Get condition attributes with operators and value options',
    description:
      'Returns all condition attributes with their associated operators and dynamically generated value configurations for authenticated admin users.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Attributes and operators retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - invalid or missing JWT access token',
  })
  async getAttributesWithOperators() {
    const data = await this.conditionsService.getAttributesWithOperators();
    return {
      success: true,
      data,
    };
  }
}
