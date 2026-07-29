import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Scenes, session, Telegraf } from 'telegraf';
import { CartsService } from '../carts/carts.service';
import { OrdersService } from '../orders/orders.service';
import { createOrderWizard, OrderWizardItem, OrderWizardState } from './scenes/order.wizard';

interface PopulatedCartProduct {
  _id: string;
  name: string;
  price: number;
  discountPercent: number;
}

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private bot?: Telegraf<Scenes.WizardContext>;

  constructor(
    private readonly configService: ConfigService,
    private readonly cartsService: CartsService,
    private readonly ordersService: OrdersService,
  ) {}

  async onModuleInit() {
    const token = this.configService.get<string>('TELEGRAM_BOT_TOKEN');
    if (!token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN не задан — бот заказов не запущен');
      return;
    }

    const bot = new Telegraf<Scenes.WizardContext>(token);
    const orderWizard = createOrderWizard(this.ordersService, this.configService);
    const stage = new Scenes.Stage<Scenes.WizardContext>([orderWizard]);

    bot.use(session());
    bot.use(stage.middleware());

    bot.start(async (ctx) => {
      const payload = ctx.startPayload;
      if (!payload?.startsWith('cart_')) {
        await ctx.reply(
          'Чтобы оформить заказ, выберите товары в каталоге и нажмите «Оформить в Telegram».',
        );
        return;
      }

      const cartId = payload.slice('cart_'.length);
      let cart;
      try {
        cart = await this.cartsService.findOne(cartId);
      } catch {
        await ctx.reply('Корзина не найдена или устарела. Попробуйте оформить заказ заново.');
        return;
      }

      const items: OrderWizardItem[] = cart.items.map((item) => {
        const product = item.product as unknown as PopulatedCartProduct;
        const price = product.discountPercent
          ? Math.round(product.price * (1 - product.discountPercent / 100))
          : product.price;
        return {
          product: product._id.toString(),
          productName: product.name,
          size: item.size,
          qty: item.qty,
          price,
        };
      });
      const totalPrice = items.reduce((sum, item) => sum + item.price * item.qty, 0);

      const initialState: Partial<OrderWizardState> = { items, totalPrice };
      await ctx.scene.enter('order-wizard', initialState);
    });

    bot.catch((err) => {
      this.logger.error(`Telegram bot error: ${err}`);
    });

    try {
      // launch() резолвится только после успешного getMe() и старта polling —
      // сеть до Telegram может быть недоступна, и это не должно ронять весь backend
      await bot.launch();
      this.bot = bot;
      this.logger.log('Telegram-бот запущен (long polling)');
    } catch (err) {
      this.logger.error(
        `Не удалось запустить Telegram-бота (заказы через бота недоступны): ${err}`,
      );
    }
  }

  onModuleDestroy() {
    this.bot?.stop('module destroy');
  }
}
