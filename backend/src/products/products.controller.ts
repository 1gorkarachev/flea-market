import { Controller, Get, Param, Query } from '@nestjs/common';
import { QueryProductDto } from './dto/query-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: QueryProductDto) {
    return this.productsService.findPublic(query);
  }

  @Get('recommended')
  findRecommended(@Query('limit') limit?: string) {
    const numLimit = limit ? Number(limit) : undefined;

    return this.productsService.findRecommended(numLimit);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOnePublic(id);
  }
}
