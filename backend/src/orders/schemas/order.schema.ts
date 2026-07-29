import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
import { DeliveryMethod } from '../../common/enums/delivery-method.enum';
import { OrderStatus } from '../../common/enums/order-status.enum';

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Product', required: true })
  product: Types.ObjectId;

  // Название и цена фиксируются на момент заказа — карточка товара может
  // измениться или вовсе исчезнуть позже, а история заказа должна остаться верной
  @Prop({ required: true, trim: true })
  productName: string;

  @Prop({ required: true, trim: true })
  size: string;

  @Prop({ required: true, min: 1 })
  qty: number;

  @Prop({ required: true, min: 0 })
  price: number;
}

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

export type OrderDocument = Order & Document;

@Schema({ timestamps: true })
export class Order {
  @Prop({ type: [OrderItemSchema], required: true })
  items: OrderItem[];

  @Prop({ required: true, min: 0 })
  totalPrice: number;

  @Prop({ required: true })
  telegramChatId: number;

  @Prop()
  telegramUserId?: number;

  @Prop({ trim: true })
  telegramUsername?: string;

  @Prop({ trim: true })
  telegramFirstName?: string;

  @Prop({ trim: true })
  telegramLastName?: string;

  @Prop({ required: true, enum: DeliveryMethod })
  deliveryMethod: DeliveryMethod;

  @Prop({ trim: true })
  deliveryAddress?: string;

  @Prop({ required: true, trim: true })
  contactPhone: string;

  @Prop({ required: true, enum: OrderStatus, default: OrderStatus.New })
  status: OrderStatus;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
