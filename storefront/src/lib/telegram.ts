declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        openTelegramLink: (url: string) => void;
      };
    };
  }
}

// Скрипт telegram-web-app.js подключён всегда, поэтому window.Telegram.WebApp
// существует и в обычном браузере — но там openTelegramLink() ничего не
// делает (нет моста с настоящим клиентом Telegram). Единственный надёжный
// признак реального запуска внутри Mini App — непустой initData.
export function openTelegramChat(url: string) {
  const webApp = window.Telegram?.WebApp;
  if (webApp?.initData) {
    webApp.openTelegramLink(url);
  } else {
    window.open(url, '_blank');
  }
}
