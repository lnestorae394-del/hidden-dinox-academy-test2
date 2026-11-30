HIDDENDINOX PARTNERS BOT

1. Распакуйте архив.
2. Скопируйте partner-bot.js в корень существующего проекта Hidden Dinox Academy — рядом с server.js и package.json.
3. Отправьте новый файл в тот же GitHub-репозиторий.
4. В Render создайте отдельный Background Worker из этого же репозитория.
   Build Command: npm install
   Start Command: node partner-bot.js
5. Добавьте Environment Variables:
   PARTNER_BOT_TOKEN = токен Telegram-бота от BotFather
   FIREBASE_KEY = то же значение, что использует основной сервер
   FIREBASE_PROJECT_ID = ai-boost-10540

Основной server.js менять не нужно.

ВАЖНО:
Этот файл ожидает, что модуль ./academy/firebase-init экспортирует initFirebase,
а Firebase хранит данные по адресу referrals/{traderId}.academy.registration
и referrals/{traderId}.academy.first_deposit с полем verified: true.
Перед использованием проверьте эти имена полей и формат суммы в вашем postback-коде.
