declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        openTelegramLink: (url: string) => void;
      };
    };
  }
}

// Внутри Mini App обычная ссылка на t.me открывается некорректно —
// нужен специальный метод SDK. В обычном браузере просто открываем ссылку.
export function openTelegramChat(url: string) {
  const webApp = window.Telegram?.WebApp;
  if (webApp?.openTelegramLink) {
    webApp.openTelegramLink(url);
  } else {
    window.open(url, '_blank');
  }
}
