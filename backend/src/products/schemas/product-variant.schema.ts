import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class ProductVariant {
  @Prop({ required: true, trim: true })
  size: string;

  @Prop({ required: true, min: 0, default: 0 })
  stock: number;
}

export const ProductVariantSchema = SchemaFactory.createForClass(ProductVariant);
