import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DeliveryMethod } from '../common/enums/delivery-method.enum';
import { OrderStatus } from '../common/enums/order-status.enum';
import { Order, OrderDocument } from './schemas/order.schema';

export interface CreateOrderInput {
  items: { product: string; productName: string; size: string; qty: number; price: number }[];
  totalPrice: number;
  telegramChatId: number;
  telegramUserId?: number;
  telegramUsername?: string;
  telegramFirstName?: string;
  telegramLastName?: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  contactPhone: string;
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
  ) {}

  create(input: CreateOrderInput): Promise<OrderDocument> {
    return this.orderModel.create(input);
  }

  findAll(): Promise<OrderDocument[]> {
    return this.orderModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<OrderDocument> {
    const order = await this.orderModel.findById(id).exec();
    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }
    return order;
  }

  async updateStatus(id: string, status: OrderStatus): Promise<OrderDocument> {
    const order = await this.orderModel.findByIdAndUpdate(id, { status }, { new: true }).exec();
    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }
    return order;
  }
}
