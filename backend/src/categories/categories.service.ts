import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category, CategoryDocument } from './schemas/category.schema';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  findAll(): Promise<CategoryDocument[]> {
    return this.categoryModel.find().populate('parent', 'name').sort({ name: 1 }).exec();
  }

  async findOne(id: string): Promise<CategoryDocument> {
    const category = await this.categoryModel.findById(id).populate('parent', 'name').exec();
    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }
    return category;
  }

  async create(dto: CreateCategoryDto): Promise<CategoryDocument> {
    if (dto.parent) {
      await this.assertExists(dto.parent);
    }
    try {
      const category = await this.categoryModel.create(dto);
      return category.populate('parent', 'name');
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Категория с таким названием уже существует');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryDocument> {
    if (dto.parent !== undefined && dto.parent !== null) {
      if (dto.parent === id) {
        throw new BadRequestException('Категория не может быть родителем самой себе');
      }
      await this.assertExists(dto.parent);
      const subtreeIds = await this.getSubtreeIds(id);
      if (subtreeIds.includes(dto.parent)) {
        throw new BadRequestException(
          'Нельзя переместить категорию в одну из её же подкатегорий',
        );
      }
    }

    try {
      const category = await this.categoryModel
        .findByIdAndUpdate(id, dto, { new: true })
        .populate('parent', 'name')
        .exec();
      if (!category) {
        throw new NotFoundException('Категория не найдена');
      }
      return category;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Категория с таким названием уже существует');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const usedByProducts = await this.productModel.exists({ category: id });
    if (usedByProducts) {
      throw new BadRequestException(
        'Нельзя удалить категорию, которая используется товарами',
      );
    }

    const hasChildren = await this.categoryModel.exists({ parent: id });
    if (hasChildren) {
      throw new BadRequestException(
        'Нельзя удалить категорию, у которой есть подкатегории',
      );
    }

    const result = await this.categoryModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Категория не найдена');
    }
  }

  // id самой категории + id всех вложенных подкатегорий любого уровня.
  // Используется, чтобы при фильтрации по родительской категории учитывались
  // и товары, отмеченные более специфичными дочерними категориями.
  async getSubtreeIds(rootId: string): Promise<string[]> {
    const ids = [rootId];
    let frontier = [rootId];

    while (frontier.length > 0) {
      const children = await this.categoryModel
        .find({ parent: { $in: frontier } })
        .select('_id')
        .exec();
      const childIds = children.map((c) => c._id.toString());
      if (childIds.length === 0) break;
      ids.push(...childIds);
      frontier = childIds;
    }

    return ids;
  }

  private async assertExists(id: string): Promise<void> {
    const exists = await this.categoryModel.exists({ _id: id });
    if (!exists) {
      throw new NotFoundException('Родительская категория не найдена');
    }
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return Boolean(error) && typeof error === 'object' && (error as { code?: number }).code === 11000;
  }
}
