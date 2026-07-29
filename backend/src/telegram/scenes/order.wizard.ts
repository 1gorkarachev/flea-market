import { ConfigService } from '@nestjs/config';
import { Markup, Scenes } from 'telegraf';
import { DeliveryMethod } from '../../common/enums/delivery-method.enum';
import { OrdersService } from '../../orders/orders.service';

export interface OrderWizardItem {
  product: string;
  productName: string;
  size: string;
  qty: number;
  price: number;
}

export interface OrderWizardState {
  items: OrderWizardItem[];
  totalPrice: number;
  stage: 'delivery' | 'address' | 'phone' | 'confirm';
  deliveryMethod?: DeliveryMethod;
  deliveryAddress?: string;
  contactPhone?: string;
}

const deliveryLabels: Record<DeliveryMethod, string> = {
  [DeliveryMethod.Pickup]: 'Самовывоз',
  [DeliveryMethod.Courier]: 'Доставка курьером',
};

function formatItems(state: OrderWizardState): string {
  const lines = state.items.map(
    (item) => `• ${item.productName} (${item.size}) × ${item.qty} — ${item.price * item.qty} ₽`,
  );
  return [...lines, '', `Итого: ${state.totalPrice} ₽`].join('\n');
}

function shortOrderNumber(id: string): string {
  return id.slice(-6).toUpperCase();
}

const phoneKeyboard = Markup.keyboard([Markup.button.contactRequest('📱 Отправить номер')]).resize();
const confirmKeyboard = Markup.inlineKeyboard([
  Markup.button.callback('✅ Подтвердить', 'confirm:yes'),
  Markup.button.callback('✖️ Отменить', 'confirm:no'),
]);

export function createOrderWizard(ordersService: OrdersService, configService: ConfigService) {
  return new Scenes.WizardScene<Scenes.WizardContext>(
    'order-wizard',
    async (ctx) => {
      const state = ctx.wizard.state as OrderWizardState;
      state.stage = 'delivery';
      await ctx.reply(`Ваш заказ:\n\n${formatItems(state)}`);
      await ctx.reply(
        'Как вам удобнее получить заказ?',
        Markup.inlineKeyboard([
          Markup.button.callback(deliveryLabels[DeliveryMethod.Pickup], 'delivery:pickup'),
          Markup.button.callback(deliveryLabels[DeliveryMethod.Courier], 'delivery:courier'),
        ]),
      );
      return ctx.wizard.next();
    },
    // Дальше — один «роутер» на все оставшиеся шаги: переключается по state.stage,
    // не продвигая курсор визарда — это проще, чем расставлять условные переходы
    // между шагами по индексам.
    async (ctx) => {
      const state = ctx.wizard.state as OrderWizardState;
      const messageText =
        ctx.message && 'text' in ctx.message ? (ctx.message.text as string).trim() : undefined;

      if (messageText === '/cancel') {
        await ctx.reply('Заказ отменён.', Markup.removeKeyboard());
        return ctx.scene.leave();
      }

      if (state.stage === 'delivery') {
        const data = (ctx.callbackQuery as { data?: string } | undefined)?.data;
        if (!data?.startsWith('delivery:')) {
          await ctx.reply('Пожалуйста, выберите способ получения кнопкой выше.');
          return;
        }
        await ctx.answerCbQuery().catch(() => undefined);
        const method = data === 'delivery:pickup' ? DeliveryMethod.Pickup : DeliveryMethod.Courier;
        state.deliveryMethod = method;

        if (method === DeliveryMethod.Courier) {
          state.stage = 'address';
          await ctx.reply('Введите адрес доставки:');
        } else {
          state.stage = 'phone';
          await ctx.reply(
            'Укажите номер телефона для связи — кнопкой ниже или напишите вручную.',
            phoneKeyboard,
          );
        }
        return;
      }

      if (state.stage === 'address') {
        if (!messageText) {
          await ctx.reply('Пожалуйста, напишите адрес текстом.');
          return;
        }
        state.deliveryAddress = messageText;
        state.stage = 'phone';
        await ctx.reply(
          'Укажите номер телефона для связи — кнопкой ниже или напишите вручную.',
          phoneKeyboard,
        );
        return;
      }

      if (state.stage === 'phone') {
        const contact = (ctx.message as { contact?: { phone_number?: string } } | undefined)?.contact;
        const phone = contact?.phone_number ?? messageText;
        if (!phone) {
          await ctx.reply('Пожалуйста, отправьте номер телефона.');
          return;
        }
        state.contactPhone = phone;
        state.stage = 'confirm';

        const summary = [
          'Проверьте заказ:',
          '',
          formatItems(state),
          '',
          `Способ получения: ${deliveryLabels[state.deliveryMethod!]}`,
          state.deliveryAddress ? `Адрес: ${state.deliveryAddress}` : null,
          `Телефон: ${state.contactPhone}`,
        ]
          .filter((line) => line !== null)
          .join('\n');

        await ctx.reply(summary, Markup.removeKeyboard());
        await ctx.reply('Всё верно?', confirmKeyboard);
        return;
      }

      if (state.stage === 'confirm') {
        const data = (ctx.callbackQuery as { data?: string } | undefined)?.data;
        if (!data?.startsWith('confirm:')) {
          await ctx.reply('Пожалуйста, используйте кнопки выше.');
          return;
        }
        await ctx.answerCbQuery().catch(() => undefined);

        if (data === 'confirm:no') {
          await ctx.reply('Заказ отменён.');
          return ctx.scene.leave();
        }

        const from = ctx.from!;
        const order = await ordersService.create({
          items: state.items,
          totalPrice: state.totalPrice,
          telegramChatId: ctx.chat!.id,
          telegramUserId: from.id,
          telegramUsername: from.username,
          telegramFirstName: from.first_name,
          telegramLastName: from.last_name,
          deliveryMethod: state.deliveryMethod!,
          deliveryAddress: state.deliveryAddress,
          contactPhone: state.contactPhone!,
        });
        const orderNumber = shortOrderNumber(order._id.toString());

        await ctx.reply(
          `Спасибо! Заказ №${orderNumber} оформлен. Мы свяжемся с вами для подтверждения.`,
        );

        const adminChatId = configService.get<string>('TELEGRAM_ADMIN_CHAT_ID');
        if (adminChatId) {
          await ctx.telegram
            .sendMessage(
              adminChatId,
              [
                `Новый заказ №${orderNumber}`,
                '',
                formatItems(state),
                '',
                `Способ получения: ${deliveryLabels[state.deliveryMethod!]}`,
                state.deliveryAddress ? `Адрес: ${state.deliveryAddress}` : null,
                `Телефон: ${state.contactPhone}`,
                `От: ${[from.first_name, from.last_name].filter(Boolean).join(' ')}${
                  from.username ? ` (@${from.username})` : ''
                }`,
              ]
                .filter((line) => line !== null)
                .join('\n'),
            )
            .catch(() => undefined);
        }

        return ctx.scene.leave();
      }
    },
  );
}
