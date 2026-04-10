# PUBGFriends (Next.js MVP)

Сайт для подбора напарников в PUBG PC.

## Что готово
- Главная страница с лентой заявок
- Фильтры: регион, режим, микрофон, K/D
- Форма создания новой заявки
- Реальный API `GET/POST /api/lfg`
- Prisma + SQLite база (`prisma/schema.prisma`, `prisma/dev.db`)
- Черновики бэкенда в `docs/`:
  - `docs/database.sql`
  - `docs/api.md`

## Запуск
```bash
npm install
npx prisma migrate dev
npm run dev
```

Открыть: `http://localhost:3000`

## Discord авторизация
В `.env` заполнить:
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL=http://localhost:3000`
- `AUTH_DISCORD_ID`
- `AUTH_DISCORD_SECRET`

В Discord Developer Portal для OAuth2 добавить callback URL:
- `http://localhost:3000/api/auth/callback/discord`

## PUBG API (живые игровые показатели)
В `.env` заполнить:
- `PUBG_API_KEY` (ключ из PUBG Developer Portal)
- `PUBG_PLATFORM=steam`
- `PUBG_PLAYER_NAME` (опционально; если пусто, берется Discord-имя)

## Полезные команды
```bash
npm run lint
npm run build
```

## Следующие шаги
1. Подключить PostgreSQL и Prisma.
2. Перенести данные из моков в БД.
3. Добавить авторизацию через Discord (NextAuth).
4. Добавить отклики на заявку и личные сообщения.
