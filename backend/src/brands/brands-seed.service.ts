import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { Brand, BrandDocument } from './schemas/brand.schema';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// Раньше brand был свободным текстовым полем на товаре. Здесь встречающиеся
// значения превращаются в обычные документы Brand, а товары — переводятся
// на ссылку по ObjectId.
@Injectable()
export class BrandsSeedService implements OnModuleInit {
  private readonly logger = new Logger(BrandsSeedService.name);

  constructor(
    @InjectModel(Brand.name)
    private readonly brandModel: Model<BrandDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  async onModuleInit() {
    const collection = this.productModel.collection;

    // Ремонт данных: из-за использования Types.ObjectId вместо Schema.Types.ObjectId
    // в @Prop() поле brand временно компилировалось как Mixed и могло сохранить
    // значение обычной строкой вместо ObjectId. Если строка похожа на ObjectId
    // существующего бренда — это порча, а не название, чиним точечно.
    const objectIdLikeDocs = await collection
      .find({ brand: { $type: 'string', $regex: OBJECT_ID_PATTERN } })
      .toArray();
    let repairedCount = 0;
    for (const doc of objectIdLikeDocs) {
      const existingBrand = await this.brandModel.findById(doc.brand).exec();
      if (existingBrand) {
        await collection.updateOne(
          { _id: doc._id },
          { $set: { brand: new Types.ObjectId(doc.brand as unknown as string) } },
        );
        repairedCount += 1;
      }
    }
    if (repairedCount > 0) {
      this.logger.log(`Исправлено товаров со строковым полем brand: ${repairedCount}`);
    }

    const distinctBrands: string[] = await collection.distinct('brand', {
      brand: { $type: 'string' },
    });

    for (const rawName of distinctBrands) {
      const name = rawName.trim();
      if (!name) continue;

      let brand = await this.brandModel.findOne({ name }).exec();
      if (!brand) {
        brand = await this.brandModel.create({ name });
        this.logger.log(`Создан бренд из существующих товаров: ${name}`);
      }

      const result = await collection.updateMany(
        { brand: rawName },
        { $set: { brand: new Types.ObjectId(brand._id.toString()) } },
      );
      if (result.modifiedCount > 0) {
        this.logger.log(`Мигрировано товаров бренда "${name}": ${result.modifiedCount}`);
      }
    }

    // Пустая строка означает «бренд не указан» — очищаем, чтобы не упасть на касте в ObjectId
    const cleared = await collection.updateMany(
      { brand: '' },
      { $unset: { brand: '' } },
    );
    if (cleared.modifiedCount > 0) {
      this.logger.log(`Очищено пустое поле brand у товаров: ${cleared.modifiedCount}`);
    }
  }
}
