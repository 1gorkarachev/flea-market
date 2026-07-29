import { Module } from '@nestjs/common';
import { CartsModule } from '../carts/carts.module';
import { OrdersModule } from '../orders/orders.module';
import { TelegramService } from './telegram.service';

@Module({
  imports: [CartsModule, OrdersModule],
  providers: [TelegramService],
})
export class TelegramModule {}
