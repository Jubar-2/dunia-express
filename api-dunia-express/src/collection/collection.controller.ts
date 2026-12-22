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
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { Action } from '../casl/ability.factory.js';
import { CheckAbilities } from '../casl/decorators/check-abilities.decorator.js';
import { AbilitiesGuard } from '../casl/abilities/abilities.guard.js';
import { CentralizedExceptionFilter } from '../common/filters/http-exception.filter.js';
import { ResponseTransformInterceptor } from '../common/interceptors/response-transform.interceptor.js';
import { CollectionService } from './collection.service.js';
import {
  CollectionQueryDto,
  CreateCollectionDto,
  PreviewCollectionDto,
  UpdateCollectionDto,
} from './dto/index.js';

@ApiTags('Collections')
@Controller(['api/collections', 'collections', 'api/collection', 'collection'])
@UseFilters(CentralizedExceptionFilter)
@UseInterceptors(ResponseTransformInterceptor)
export class CollectionController {
  constructor(private readonly collectionService: CollectionService) {}

  /**
   * 1. Create Collection: POST /collections
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary: 'Create a new collection with rules and conditions',
    description:
      'Creates a collection along with its dynamic rules and conditions in a single database transaction.',
  })
  @ApiBody({
    type: CreateCollectionDto,
    description: 'Collection details and optional dynamic rules',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Collection created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Validation failed, empty conditions, or invalid attribute/operator IDs',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - invalid or missing JWT access token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Forbidden - user does not have permission to manage ecommerce collections',
  })
  async create(@Body() createCollectionDto: CreateCollectionDto) {
    return this.collectionService.create(createCollectionDto);
  }

  /**
   * 2. Get Collection List: GET /collections
   */
  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get paginated list of collections',
    description:
      'Returns paginated collections with optional search by title/description and status filtering.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Collections retrieved successfully',
  })
  async findAll(@Query() query?: CollectionQueryDto) {
    return this.collectionService.findAll(query);
  }

  @Public()
  @Get('conditions/metadata')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get condition attributes and operators for collection rules',
  })
  async getConditionMetadata() {
    return this.collectionService.getConditionMetadata();
  }

  /**
   * 3. Get Single Collection: GET /collections/:id
   */
  @Public()
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get single collection details by ID',
    description:
      'Returns complete collection details including ordered rules, conditions, and references.',
  })
  @ApiParam({ name: 'id', description: 'Collection UUID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Collection details retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Collection not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid UUID format',
  })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.collectionService.findById(id);
  }

  /**
   * 4. Update Collection: PATCH /collections/:id
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary: 'Update collection details and optionally replace rules',
    description:
      'Supports partial updates. If collectionRules is omitted, rules remain unchanged. If provided, replaces all rules in a transaction.',
  })
  @ApiParam({ name: 'id', description: 'Collection UUID' })
  @ApiBody({
    type: UpdateCollectionDto,
    description: 'Partial collection fields and optional replacement rules',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Collection updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Collection not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation failed or invalid attribute/operator IDs',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - invalid or missing JWT access token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Forbidden - user does not have permission to manage ecommerce collections',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCollectionDto: UpdateCollectionDto,
  ) {
    return this.collectionService.update(id, updateCollectionDto);
  }

  /**
   * 5. Delete Collection: DELETE /collections/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary: 'Delete collection by ID',
    description:
      'Safely deletes a collection and its dependent rules and conditions without deleting products.',
  })
  @ApiParam({ name: 'id', description: 'Collection UUID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Collection deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Collection not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid UUID format',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - invalid or missing JWT access token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Forbidden - user does not have permission to manage ecommerce collections',
  })
  async delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.collectionService.delete(id);
  }

  /**
   * Preview Collection: POST /collections/preview
   */
  @Post(['preview', 'collection/preview'])
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary: 'Preview dynamic collection products',
    description:
      'Evaluates dynamic collection rules across products, variants, and collections, returning matching product records based on include/exclude logic and condition criteria.',
  })
  @ApiBody({
    type: PreviewCollectionDto,
    description: 'Collection rules and conditions to evaluate for the preview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description:
      'Matching products retrieved successfully for collection preview',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Invalid collection rules, empty conditions, unsupported target types, or invalid attribute/operator IDs',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - invalid or missing JWT access token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Forbidden - user does not have permission to manage ecommerce collections',
  })
  getPreviewCollection(@Body() body: PreviewCollectionDto) {
    return this.collectionService.preview(body);
  }
}
