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
- `public/media/ui/` содержит скриншоты PluginPack в WebP. Для Contour используется кадр с настроенными полосами из `design/eq-concepts/`, для остальных плагинов — `design/paper-module/`.
- `public/media/audio/` содержит демо из `references/listen/air/` и `references/listen/facet/`, включая разность обработанного и исходного вокала. `shared/spectra.json` и `shared/waveforms.json` рассчитаны из аудиофайлов.

Для повторного расчёта графиков установите FFmpeg и выполните `node build/measure-audio.mjs "путь к PluginPack/references/listen/air"`.

Витрина не включает исходники, установщик или исполняемые файлы PluginPack. Раздел «Сборка» воспроизводит команды для Windows из `HANDOFF.md`.
