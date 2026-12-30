import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  getCanonicalImageExtension,
  isAllowedImageExtensionForMime,
  validateUploadedImageFile,
} from './product-upload.util.js';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { AbilitiesGuard } from '../casl/abilities/abilities.guard.js';
import { CheckAbilities } from '../casl/decorators/check-abilities.decorator.js';
import { Action } from '../casl/ability.factory.js';
import { CentralizedExceptionFilter } from '../common/filters/http-exception.filter.js';
import { ResponseTransformInterceptor } from '../common/interceptors/response-transform.interceptor.js';
import { ProductService } from './product.service.js';
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductDto,
} from './dto/index.js';

@ApiTags('Products')
@Controller(['api/products', 'products'])
@UseFilters(CentralizedExceptionFilter)
@UseInterceptors(ResponseTransformInterceptor)
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all products with filtering and pagination' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Products retrieved successfully',
  })
  async findAll(@Query() query: QueryProductDto) {
    return this.productService.findAll(query);
  }

  @Public()
  @Get('featured')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'List active featured products with pagination (cached 5m)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Featured products retrieved successfully',
  })
  async findFeatured(@Query() query: QueryProductDto) {
    return this.productService.findFeatured(query);
  }

  @Public()
  @Get('cursor')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'List products using high-performance cursor-based pagination',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Products retrieved successfully with cursor pagination',
  })
  async findAllCursor(@Query() query: QueryProductDto) {
    return this.productService.findAllCursor(query);
  }

  @Public()
  @Get('types')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Search existing product types' })
  async findProductTypes(@Query('search') search?: string) {
    return this.productService.findProductTypes(search);
  }

  @Post('types')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({ summary: 'Create or reuse a product type' })
  async createProductType(
    @Body('title') title: string,
    @Body('label') label?: string,
  ) {
    return this.productService.createProductType(
      typeof title === 'string' ? title : '',
      typeof label === 'string' ? label : undefined,
    );
  }

  @Public()
  @Get('tags')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Search existing product tags' })
  async findTags(@Query('search') search?: string) {
    return this.productService.findTags(search);
  }

  @Post('tags')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({ summary: 'Create or reuse a product tag' })
  async createTag(@Body('value') value: string) {
    return this.productService.createTag(typeof value === 'string' ? value : '');
  }

  @Public()
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get single product by UUID or slug' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Product retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async findOne(@Param('id') idOrSlug: string) {
    return this.productService.findByIdOrSlug(idOrSlug);
  }

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload product images (Requires ecommerce_user or admin role)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      storage: memoryStorage(),
      fileFilter: (_req, file, cb) => {
        if (
          !getCanonicalImageExtension(file.mimetype) ||
          !isAllowedImageExtensionForMime(file.originalname, file.mimetype)
        ) {
          return cb(
            new BadRequestException(
              'Only image files (jpeg, jpg, png, webp, gif, avif) with matching extensions are allowed',
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        files: 10,
        fileSize: 5 * 1024 * 1024, // 5MB per file
      },
    }),
  )
  uploadImages(
    @UploadedFiles()
    files: Array<{
      filename?: string;
      originalname: string;
      mimetype: string;
      size: number;
      buffer?: Buffer;
    }>,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one image file is required');
    }

    // Validate all files (MIME, extension, magic bytes) before writing any file to disk
    const validated = files.map((file) => {
      const safeExt = validateUploadedImageFile(file);
      return {
        file,
        safeFilename: `${randomUUID()}${safeExt}`,
      };
    });

    const uploadDir = join(process.cwd(), 'uploads', 'products');
    mkdirSync(uploadDir, { recursive: true });

    return validated.map(({ file, safeFilename }) => {
      const targetPath = join(uploadDir, safeFilename);
      writeFileSync(targetPath, file.buffer!, { flag: 'wx' });

      return {
        url: `/uploads/products/${safeFilename}`,
        filename: safeFilename,
        originalName: basename(file.originalname || safeFilename),
        mimetype: file.mimetype.trim().toLowerCase(),
        size: file.size,
      };
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary: 'Create a new product (Requires ecommerce_user or admin role)',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Product created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation failed or invalid payload',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Referenced category or brand not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden: User role does not have required permissions',
  })
  async create(
    @Body() createProductDto: CreateProductDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.productService.create(createProductDto, userId);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary:
      'Update existing product by UUID (Requires ecommerce_user or admin role)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Product updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation failed or invalid payload',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden: User role does not have required permissions',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productService.update(id, updateProductDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: Action.Manage, subject: 'ecommerce' })
  @ApiOperation({
    summary: 'Delete product by UUID (Requires ecommerce_user or admin role)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Product deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden: User role does not have required permissions',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.productService.delete(id);
  }
}
