import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { Category, CategoryDocument } from './schemas/category.schema';

// Категории раньше были фиксированным enum на товаре ('clothing' | 'shoes').
// Здесь эти значения превращаются в обычные документы Category, а старые
// товары с таким строковым полем — переводятся на ссылку по ObjectId.
const LEGACY_CATEGORY_NAMES: Record<string, string> = {
  clothing: 'Одежда',
  shoes: 'Обувь',
};

@Injectable()
export class CategoriesSeedService implements OnModuleInit {
  private readonly logger = new Logger(CategoriesSeedService.name);

  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  async onModuleInit() {
    const idByLegacyValue = new Map<string, string>();

    for (const [legacyValue, name] of Object.entries(LEGACY_CATEGORY_NAMES)) {
      let category = await this.categoryModel.findOne({ name }).exec();
      if (!category) {
        category = await this.categoryModel.create({ name });
        this.logger.log(`Создана категория по умолчанию: ${name}`);
      }
      idByLegacyValue.set(legacyValue, category._id.toString());
    }

    // Раньше поле category было строкой ('clothing'/'shoes'), теперь это ObjectId.
    // Обновляем такие документы напрямую через драйвер, минуя Mongoose-схему,
    // чтобы не упасть на попытке скастовать старую строку в ObjectId.
    const collection = this.productModel.collection;
    for (const [legacyValue, categoryId] of idByLegacyValue.entries()) {
      const result = await collection.updateMany(
        { category: legacyValue },
        { $set: { category: new Types.ObjectId(categoryId) } },
      );
      if (result.modifiedCount > 0) {
        this.logger.log(
          `Мигрировано товаров категории "${legacyValue}": ${result.modifiedCount}`,
        );
      }
    }

    // Поле subcategory (свободный текст) заменено деревом категорий — подчищаем старые данные
    const cleanupResult = await collection.updateMany(
      { subcategory: { $exists: true } },
      { $unset: { subcategory: '' } },
    );
    if (cleanupResult.modifiedCount > 0) {
      this.logger.log(
        `Удалено устаревшее поле subcategory у товаров: ${cleanupResult.modifiedCount}`,
      );
    }

    // Ремонт данных: из-за использования Types.ObjectId вместо Schema.Types.ObjectId
    // в @Prop() поле category/parent временно компилировалось как Mixed и сохраняло
    // значения обычной строкой вместо ObjectId. Чиним такие документы точечно.
    const stringCategoryDocs = await collection.find({ category: { $type: 'string' } }).toArray();
    for (const doc of stringCategoryDocs) {
      await collection.updateOne(
        { _id: doc._id },
        { $set: { category: new Types.ObjectId(doc.category as unknown as string) } },
      );
    }
    if (stringCategoryDocs.length > 0) {
      this.logger.log(
        `Исправлено товаров со строковым полем category: ${stringCategoryDocs.length}`,
      );
    }

    const stringParentDocs = await this.categoryModel.collection
      .find({ parent: { $type: 'string' } })
      .toArray();
    for (const doc of stringParentDocs) {
      await this.categoryModel.collection.updateOne(
        { _id: doc._id },
        { $set: { parent: new Types.ObjectId(doc.parent as unknown as string) } },
      );
    }
    if (stringParentDocs.length > 0) {
      this.logger.log(
        `Исправлено категорий со строковым полем parent: ${stringParentDocs.length}`,
      );
    }
  }
}
