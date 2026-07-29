import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

@Schema({ _id: false })
export class CartItem {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Product', required: true })
  product: Types.ObjectId;

  @Prop({ required: true, trim: true })
  size: string;

  @Prop({ required: true, min: 1 })
  qty: number;
}

export const CartItemSchema = SchemaFactory.createForClass(CartItem);

export type CartDocument = Cart & Document;

@Schema({ timestamps: true })
export class Cart {
  @Prop({ type: [CartItemSchema], default: [] })
  items: CartItem[];

  // Черновик корзины, не превращённый в заказ через бота, удаляется автоматически
  @Prop({ default: () => new Date(Date.now() + DRAFT_TTL_MS) })
  expiresAt: Date;
}

export const CartSchema = SchemaFactory.createForClass(Cart);
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
