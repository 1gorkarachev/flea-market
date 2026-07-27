import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
import { ProductGender } from '../../common/enums/product-gender.enum';
import { ProductVariant, ProductVariantSchema } from './product-variant.schema';

export type ProductDocument = Product & Document;

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Category', required: true })
  category: Types.ObjectId;

  @Prop({ required: true, enum: ProductGender, default: ProductGender.Unisex })
  gender: ProductGender;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Brand', default: null })
  brand: Types.ObjectId | null;

  @Prop({ trim: true })
  color?: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ min: 0, max: 100, default: 0 })
  discountPercent: number;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ type: [ProductVariantSchema], default: [] })
  variants: ProductVariant[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isRecommended: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
