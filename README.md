# PK Plugin Pack

Русскоязычная витрина набора PackAudio. Поиск и фильтры работают на странице. Каталог собирается в HTML из `shared/plugins.json`, поэтому карточки доступны при отключённых скриптах.

## Локальный запуск

Для Windows нажмите дважды `START_SITE.cmd` или выполните команды из папки проекта в Node.js 22.18+.

```powershell
npm ci
npm run build
npm start
```

Для разработки используйте `npm run dev`. Готовая статическая версия находится в `dist/`. Сайт не требует базы данных или отдельного API.

## Файлы сайта

- `src/` содержит стили и TypeScript для каталога, навигации и аудиоплеера.
- `shared/plugins.json` содержит названия, категории и описания.
- `public/media/ui/` содержит оригинальные скриншоты PluginPack из `design/paper-module/` в WebP.
- `public/media/audio/` содержит MP3 из `references/listen/air/` и `references/listen/facet/`. Данные волновой формы в `shared/waveforms.json` получены из исходных WAV.

Витрина не включает исходники, установщик или исполняемые файлы PluginPack. Раздел «Сборка» воспроизводит команды для Windows из `HANDOFF.md`.
