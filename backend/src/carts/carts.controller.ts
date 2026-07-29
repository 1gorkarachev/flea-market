import { Body, Controller, Post } from '@nestjs/common';
import { CartsService } from './carts.service';
import { CreateCartDto } from './dto/create-cart.dto';

@Controller('carts')
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Post()
  async create(@Body() dto: CreateCartDto) {
    const cart = await this.cartsService.create(dto);
    return { id: cart._id.toString() };
  }
}
