import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateCartDto } from './dto/create-cart.dto';
import { Cart, CartDocument } from './schemas/cart.schema';

@Injectable()
export class CartsService {
  constructor(
    @InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>,
    @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
  ) {}

  async create(dto: CreateCartDto): Promise<CartDocument> {
    for (const item of dto.items) {
      const product = await this.productModel.findOne({ _id: item.product, isActive: true }).exec();
      if (!product) {
        throw new BadRequestException(`Товар ${item.product} не найден`);
      }
      const variant = product.variants.find((v) => v.size === item.size);
      if (!variant) {
        throw new BadRequestException(`У товара «${product.name}» нет размера «${item.size}»`);
      }
    }

    return this.cartModel.create({ items: dto.items });
  }

  async findOne(id: string): Promise<CartDocument> {
    const cart = await this.cartModel.findById(id).populate('items.product').exec();
    if (!cart) {
      throw new NotFoundException('Корзина не найдена или устарела');
    }
    return cart;
  }
}
