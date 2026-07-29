import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { CategoriesService } from '../categories/categories.service';
import { ProductSort } from '../common/enums/product-sort.enum';
import { UploadsService } from '../uploads/uploads.service';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';

const SORT_OPTIONS: Record<ProductSort, Record<string, 1 | -1>> = {
  [ProductSort.Newest]: { createdAt: -1 },
  [ProductSort.PriceAsc]: { price: 1 },
  [ProductSort.PriceDesc]: { price: -1 },
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly categoriesService: CategoriesService,
    private readonly uploadsService: UploadsService,
  ) {}

  private async buildFilter(query: QueryProductDto): Promise<FilterQuery<ProductDocument>> {
    const filter: FilterQuery<ProductDocument> = {};

    if (query.category) {
      // Товар может быть отмечен как самой категорией, так и любой из её
      // вложенных подкатегорий — раскрываем всё поддерево для фильтрации.
      const subtreeIds = await this.categoriesService.getSubtreeIds(query.category);
      filter.category = { $in: subtreeIds };
    }
    if (query.brand) {
      filter.brand = query.brand;
    }
    if (query.gender && query.gender.length > 0) {
      filter.gender = { $in: query.gender };
    }
    if (query.search) {
      filter.name = { $regex: query.search, $options: 'i' };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {};
      if (query.minPrice !== undefined) {
        filter.price.$gte = query.minPrice;
      }
      if (query.maxPrice !== undefined) {
        filter.price.$lte = query.maxPrice;
      }
    }

    return filter;
  }

  private async paginate(
    filter: FilterQuery<ProductDocument>,
    query: QueryProductDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const sort = SORT_OPTIONS[query.sort ?? ProductSort.Newest];

    const [items, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate(['category', 'brand'])
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  // Витрина: только активные товары
  async findPublic(query: QueryProductDto) {
    const filter = { ...(await this.buildFilter(query)), isActive: true };

    return this.paginate(filter, query);
  }

  async findOnePublic(id: string): Promise<ProductDocument> {
    const product = await this.productModel
      .findOne({ _id: id, isActive: true })
      .populate(['category', 'brand'])
      .exec();
    if (!product) {
      throw new NotFoundException('Товар не найден');
    }

    return product;
  }

  findRecommended(limit = 10): Promise<ProductDocument[]> {
    return this.productModel
      .find({ isActive: true, isRecommended: true })
      .populate(['category', 'brand'])
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  // Админка: все товары
  async findAllAdmin(query: QueryProductDto) {
    const filter = await this.buildFilter(query);

    return this.paginate(filter, query);
  }

  async findOneAdmin(id: string): Promise<ProductDocument> {
    const product = await this.productModel.findById(id).populate(['category', 'brand']).exec();
    if (!product) {
      throw new NotFoundException('Товар не найден');
    }
    return product;
  }

  async create(dto: CreateProductDto): Promise<ProductDocument> {
    const product = await this.productModel.create(dto);
    return product.populate(['category', 'brand']);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductDocument> {
    const previous = await this.productModel.findById(id).exec();
    if (!previous) {
      throw new NotFoundException('Товар не найден');
    }

    const product = await this.productModel
      .findByIdAndUpdate(id, dto, { new: true })
      .populate(['category', 'brand'])
      .exec();
    if (!product) {
      throw new NotFoundException('Товар не найден');
    }

    if (dto.images) {
      const removedImages = previous.images.filter((url) => !dto.images!.includes(url));
      if (removedImages.length > 0) {
        await this.uploadsService.deleteImages(removedImages);
      }
    }

    return product;
  }

  async remove(id: string): Promise<void> {
    const result = await this.productModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Товар не найден');
    }
    if (result.images.length > 0) {
      await this.uploadsService.deleteImages(result.images);
    }
  }
}
