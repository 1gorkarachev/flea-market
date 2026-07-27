import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { Brand, BrandDocument } from './schemas/brand.schema';

@Injectable()
export class BrandsService {
  constructor(
    @InjectModel(Brand.name)
    private readonly brandModel: Model<BrandDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  findAll(): Promise<BrandDocument[]> {
    return this.brandModel.find().sort({ name: 1 }).exec();
  }

  async findOne(id: string): Promise<BrandDocument> {
    const brand = await this.brandModel.findById(id).exec();
    if (!brand) {
      throw new NotFoundException('Бренд не найден');
    }
    return brand;
  }

  async create(dto: CreateBrandDto): Promise<BrandDocument> {
    try {
      return await this.brandModel.create(dto);
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Бренд с таким названием уже существует');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateBrandDto): Promise<BrandDocument> {
    try {
      const brand = await this.brandModel.findByIdAndUpdate(id, dto, { new: true }).exec();
      if (!brand) {
        throw new NotFoundException('Бренд не найден');
      }
      return brand;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Бренд с таким названием уже существует');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const usedByProducts = await this.productModel.exists({ brand: id });
    if (usedByProducts) {
      throw new BadRequestException('Нельзя удалить бренд, который используется товарами');
    }

    const result = await this.brandModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Бренд не найден');
    }
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return Boolean(error) && typeof error === 'object' && (error as { code?: number }).code === 11000;
  }
}
