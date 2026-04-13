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

## Supabase + Vercel деплой

1. Создай проект в Supabase и возьми строку подключения Postgres (URI).
2. Локально создай `.env` и добавь:
   - `DATABASE_URL` (Supabase connection string, желательно с `?sslmode=require`)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (URL прод-домена на Vercel)
   - `AUTH_DISCORD_ID`
   - `AUTH_DISCORD_SECRET`
   - `PUBG_API_KEY` (опционально)
   - `PUBG_PLATFORM=steam` (опционально)
   - `PUBG_PLAYER_NAME` (опционально)
3. Примени схему к базе:
   - `npx prisma migrate deploy`
4. Задеплой в Vercel и добавь те же env-переменные в Project Settings -> Environment Variables.
5. В Discord OAuth добавь callback:
   - `https://<your-domain>/api/auth/callback/discord`

Для локальной проверки можно использовать отдельную ветку БД/отдельный проект Supabase.

## Timeweb VPS + Yandex Managed PostgreSQL (RU)

1. Создай кластер PostgreSQL в Yandex Cloud и пользователя БД.
2. Разреши доступ к БД с IP твоего VPS (Security Groups / network rules).
3. На VPS установи Docker + Docker Compose plugin.
4. Склонируй проект на VPS и создай `.env` по примеру `.env.example`.
5. Укажи в `.env`:
   - `DATABASE_URL` (строка подключения к Yandex PostgreSQL)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL=https://<your-domain>`
   - `AUTH_DISCORD_ID`
   - `AUTH_DISCORD_SECRET`
6. Примени миграции:
   - `docker compose run --rm app npx prisma migrate deploy`
7. Запусти приложение:
   - `docker compose up -d --build`
8. Проверь, что сервис отвечает:
   - `http://<VPS_IP>:3000`
9. Настрой Nginx reverse proxy + HTTPS (Let's Encrypt) на домен.
10. В Discord OAuth добавь callback:
   - `https://<your-domain>/api/auth/callback/discord`

### Автодеплой-скрипты (быстрый старт)

- Первичный деплой на VPS:
  - `sudo bash scripts/deploy-vps.sh --repo <REPO_URL> --domain <YOUR_DOMAIN>`
- Последующее обновление:
  - `bash scripts/update-vps.sh /opt/pubgfriends`

## Следующие шаги
1. Подключить PostgreSQL и Prisma.
2. Перенести данные из моков в БД.
3. Добавить авторизацию через Discord (NextAuth).
4. Добавить отклики на заявку и личные сообщения.
