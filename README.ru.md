# BeatPrompt

Лёгкий таймлайн-редактор в духе DAW для разметки песен. Пока трек играет, расставляй на дорожках липсинк, движения камеры и смысловые акценты — BeatPrompt рядом с аудиофайлом хранит lossless-проект и Markdown-экспорт, готовый для LLM.

[English](README.md) · **Русский**

[![CI](https://github.com/MistaKilla/BeatPrompt/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/MistaKilla/BeatPrompt/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/MistaKilla/BeatPrompt)](https://github.com/MistaKilla/BeatPrompt/releases/latest)

**[Скачать последний релиз для Windows](https://github.com/MistaKilla/BeatPrompt/releases/latest)** — установщик или портативный exe.

![Таймлайн BeatPrompt](docs/screenshots/timeline.png)

![Выбранный сегмент и инспектор заметки](docs/screenshots/segment-note.png)

## Статус

Шаги 1–5 из [`TASK.md`](./TASK.md) реализованы:

- Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4.
- Нативный диалог открытия, доступ к файлам через capabilities, тёмная тема по умолчанию (на CSS-переменных, светлая уже подключена).
- Волна на WaveSurfer: транспорт, перемотка, линейка времени, плейхед, зум `Ctrl + wheel` относительно курсора.
- Нижний seekbar: перетаскивание ползунка для перемотки по всей песне.
- Горизонтальный скролл и зум синхронизированы между волной, линейкой и всеми дорожками.
- Дорожки тегов: встроенные и кастомные теги, запись сегментов двумя нажатиями Space.
- Выделение сегмента, ресайз за края, удаление и нижний инспектор заметок.
- Автосохранение с debounce в `<song>.beatprompt.json` и `<song>.md`, с принудительным flush перед закрытием окна.

## Требования

- Node.js 20.18+ и npm (проект сознательно использует `npm` + `package-lock.json`).
- Rust stable (проект собран на Tauri 2.12 / Rust 1.93).
- Платформенные требования Tauri v2: на Windows — MSVC Build Tools **и** Windows SDK, плюс WebView2 Runtime. Проверка: `npx tauri info`.
- `npx tauri info` может ложно сообщать об отсутствии SDK, если он установлен отдельно, а не как компонент Visual Studio; надёжнее ориентироваться на `cargo build`.
- npm-пакеты зафиксированы на миноре Tauri 2.12, Rust-крейты — на версиях, совместимых с Rust 1.93 (`tauri-plugin-fs` 2.7.1, `tauri-plugin-dialog` 2.8.4). Держи их синхронно: несовпадение major/minor между крейтом `tauri` и `@tauri-apps/api` CLI не пропускает.

## Команды

```bash
npm install          # установить зависимости
npm run dev          # только Vite (без доступа к файлам)
npm run desktop:dev  # запустить настоящее десктопное приложение
npm run desktop:build
npm run typecheck
npm test             # Vitest: время, сериализатор, нормализация проекта, хоткеи, ресайз
npm run build
```

`npm run desktop:build` создаёт портативный `src-tauri/target/release/beatprompt.exe` и NSIS-инсталлятор в `src-tauri/target/release/bundle/nsis/`. Чтобы не собирать MSI через WiX, используй `npx tauri build --bundles nsis`.

## Горячие клавиши

| Клавиши | Действие |
| --- | --- |
| `Space` (дорожка выбрана) | Открыть сегмент на плейхеде; второе нажатие — закрыть |
| `Space` (дорожка не выбрана) / `Shift + Space` | Воспроизведение / пауза |
| `Delete` / `Backspace` | Удалить выбранный сегмент |
| `Esc` | Отменить запись, закрыть инспектор или меню |
| `Ctrl`/`Cmd` + колесо | Зум вокруг курсора |
| `Shift` + колесо | Горизонтальный скролл таймлайна |
| Горизонтальный наклон колеса / тачпад | Горизонтальный скролл из любой точки таймлайна |
| Колесо | Вертикальный скролл списка дорожек |
| Клик / драг по волне | Перемотка плейхеда |
| Драг нижнего seekbar | Перемотка плейхеда |
| Клик по дорожке | Выбрать дорожку, не двигая плейхед |
| Драг края сегмента | Изменить границу, не двигая плейхед |

## Контракт сохранения

При открытии `my_song.mp3` имя проекта берётся из имени файла. Рядом с песней появляются:

| Файл | Назначение |
| --- | --- |
| `my_song.beatprompt.json` | Полное состояние проекта: дорожки, цвета, точные float-таймстемпы, заметки, кастомные теги |
| `my_song.md` | Человекочитаемый и LLM-готовый экспорт, перегенерируется при каждом сохранении |

Сериализатор Markdown детерминированный (без таймстемпов), поэтому файл перезаписывается только при реальном изменении разметки. Существующий `my_song.beatprompt.json` автоматически подхватывается при открытии аудиофайла.

Любая мутация помечает проект изменённым; [`startAutoSave()`](./src/lib/persistence.ts) ждёт 500 мс после последней правки и пишет оба файла. Перед закрытием окна изменения сохраняются принудительно.

## Права доступа к файлам

Capabilities лежат в [`src-tauri/capabilities/default.json`](./src-tauri/capabilities/default.json). Главное окно получает:

- `core:default` и `core:window:allow-destroy` (flush перед закрытием).
- `dialog:allow-open` / `dialog:allow-message`.
- `fs:allow-read-text-file`, `fs:allow-write-text-file`, `fs:allow-read-file`, `fs:allow-write-file`, `fs:allow-exists`, `fs:allow-read-dir`, `fs:allow-stat` со scope `**`.

Приложение никогда не выбирает путь само: папка всегда та, которую пользователь указал в нативном диалоге. Аудио читается через fs-плагин и декодируется из памяти, кастомный asset protocol не используется.

## Архитектура

```
src/
  types/project.ts          типы Project / Track / Segment / TagPreset + константы формата
  lib/
    project.ts              вывод путей, фабрики, парсинг и нормализация JSON
    markdown.ts             детерминированный Markdown-сериализатор
    persistence.ts          debounce-сохранение двух файлов + flush
    annotation.ts           сценарий разметки по Space (старт / закрытие / финиш)
    shortcuts.ts            чистая логика решения по Space
    timeline.ts             зум, тики, перевод px/секунды, клампы скролла
    segmentEdit.ts          математика ресайза с учётом длительности и минимума
    tags.ts                 встроенные пресеты тегов + палитра кастомных
    time.ts                 формат MM:SS.cc, парсинг таймкода, подписи линейки
    fs.ts                   нативный диалог + fs-обёртки (guard для браузера)
    theme.ts                хранение темы / класс на документе
  store/
    projectStore.ts         данные проекта + состояние открытия/сохранения + мутации
    audioStore.ts           экземпляр WaveSurfer, транспорт, плейхед, скролл, зум
    uiStore.ts              выделение, незавершённая разметка, модалки, тема, зум
  components/
    AppHeader.tsx           открыть / теги / кастомный тег / сохранение / тема
    editor/                 меню тегов, диалог кастомного тега, транспорт, workspace, инспектор
    timeline/               волна, линейка, плейхед, дорожки, сегменты, pending-блок
src-tauri/
  capabilities/default.json ACL для dialog + fs
  tauri.conf.json           окно, bundle
  src/lib.rs                Tauri builder с плагинами dialog/fs
```

### Решения, которые стоит знать

- WaveSurfer рисует волну тайлами canvas, поэтому глубокий зум не упирается в лимит одного огромного canvas даже на длинных песнях.
- Волна владеет горизонтальным скроллом; линейка и все дорожки следуют за ней через CSS-трансформ, поэтому строки выровнены пиксель в пиксель без вложенных скроллбаров.
- Сценарий Space — чистая машина состояний (`shortcuts.ts`), а side effects — в `annotation.ts`; двухшаговая логика тестируется без аудио.
- Кастомные теги хранятся в проекте (в JSON) и переживают перезапуск.

## Проверки

- `npm run typecheck`, `npm test` (63 теста) и `npm run build` проходят.
- `cargo check`, `cargo fmt --check` и `npx tauri build --debug --no-bundle` проходят на Rust 1.93 и Windows 11 SDK.
- Браузерный smoke-прогон с мок-IPC Tauri покрывает: открытие аудио, добавление пресетных и кастомных дорожек, запись сегмента по Space, правку заметки, ресайз сегмента драгом, зум, автосохранение обоих файлов и восстановление проекта после перезагрузки.
