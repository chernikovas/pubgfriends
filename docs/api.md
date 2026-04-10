# API MVP (черновик)

## Auth
- `POST /api/auth/discord/callback`
- `POST /api/auth/logout`
- `GET /api/auth/me`

## Profiles
- `GET /api/profiles?region=RU&minKd=1.5&mic=true`
- `GET /api/profiles/:id`
- `PATCH /api/profiles/me`

## LFG
- `GET /api/lfg?region=EU&mode=SQUAD&active=true`
- `POST /api/lfg`
- `PATCH /api/lfg/:id` (закрыть/обновить пост)
- `POST /api/lfg/:id/apply`
- `PATCH /api/lfg/applications/:id` (accept/reject)

## Moderation
- `POST /api/reports`
- `POST /api/users/:id/block`

## Пример payload `POST /api/lfg`
```json
{
  "mode": "SQUAD",
  "perspective": "TPP",
  "region": "RU",
  "minKd": 1.2,
  "micRequired": true,
  "note": "Ищу 2 игроков на вечерний ранкед."
}
```
