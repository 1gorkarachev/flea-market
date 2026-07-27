import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';

export type CategoryDocument = Category & Document;

@Schema({ timestamps: true })
export class Category {
  @Prop({ required: true, trim: true, unique: true })
  name: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Category', default: null })
  parent: Types.ObjectId | null;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
