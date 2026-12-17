# Разработка Kitsune

## macOS

Используются Tauri 2, React 19, TypeScript, Vite, Tailwind CSS 4 и shadcn/ui на Base UI. Для разработки нужны Node.js 24.2+ из ветки 24, Rust stable и Xcode Command Line Tools. Для запуска готового приложения эти инструменты не нужны.

```sh
cd ~/Projects/Kitsune
. "$HOME/.cargo/env"
npm ci
npm test
cargo test --manifest-path src-tauri/Cargo.toml --release
npm run build
npm run desktop
```

Команда `npm run dev` запускает браузерный вариант по адресу http://127.0.0.1:1420. Остановите его перед запуском `npm run desktop`, обе команды используют этот порт. Команда `npm run bundle` собирает новый пакет в `src-tauri/target/release/bundle/macos/Kitsune.app`. Готовая копия в корне проекта не заменяется автоматически.

## Windows

Нужны Node.js 24.2 или новее в ветке 24, Rust stable MSVC, инструменты C++ Visual Studio с Windows SDK и WebView2. Подготовка окружения описана в [руководстве Tauri](https://v2.tauri.app/start/prerequisites/). Запускайте команды в PowerShell из каталога проекта.

```powershell
npm ci
npm run check
cargo test --manifest-path src-tauri/Cargo.toml --release
npm run bundle:windows
```

Установщик NSIS появится в `src-tauri/target/release/bundle/nsis/`. Он поддерживает русский и английский языки и устанавливает приложение для текущего пользователя. Если на компьютере нет WebView2, установка компонента потребует соединения с интернетом. Для локального запуска в режиме разработки используйте `npm run desktop`.

### Кросс-сборка для Windows x64

Для сборки на Mac с LLVM MinGW, NSIS и целью Rust `x86_64-pc-windows-gnullvm` используйте `npm run bundle:windows:cross`. В `PATH` нужны `x86_64-w64-mingw32-clang`, `x86_64-w64-mingw32-windres` и `makensis`. Укажите `CARGO_TARGET_X86_64_PC_WINDOWS_GNULLVM_LINKER=x86_64-w64-mingw32-clang`. После сборки загрузчик `WebView2Loader.dll` включается в установщик посредством `tauri.gnullvm.conf.json`. Результат находится в `src-tauri/target/x86_64-pc-windows-gnullvm/release/bundle/nsis/`. Проверяйте установку, озвучку и системные диалоги на Windows перед выпуском.

## Проверка проекта

`npm run lint` проверяет JavaScript, TypeScript, React Hooks и CSS. Для исправления доступных замечаний и форматирования выполните `npm run lint:fix`. Отдельные команды Prettier — `npm run format` и `npm run format:check`. Команда `npm run check` также запускает тесты, проверку типов и сборку Vite.

Полная проверка включает rustfmt, Clippy, Ruff и тесты Rust. Установите инструменты в среду разработки один раз.

```sh
. "$HOME/.cargo/env"
rustup component add clippy rustfmt
python3 -m venv .build/tools
. .build/tools/bin/activate
python -m pip install ruff
npm run check:all
```

`eslint.config.js`, `stylelint.config.js`, `.prettierrc` и `ruff.toml` задают правила. Сборочные каталоги, лицензии и словарные выгрузки исключены из форматирования. Целостность учебных данных проверяется отдельными тестами. Код системных диалогов и атомарной записи копий находится в `src-tauri/src/main.rs`.

## Изменения и релизы

Придерживайтесь [правил проекта](../AGENTS.md). Команда `npm run check:commit -- сообщение.txt` проверяет заголовок и наличие описания. Достаточно хранить в этом файле полный текст одного коммита.

### Как работает выпуск

[Сборка Kitsune desktop](../.github/workflows/release.yml) запускается при каждом обновлении `main`. После проверок GitHub Actions собирает универсальное приложение для Apple Silicon и Intel, а также установщик NSIS для Windows x64. Артефакты можно скачать из завершённого запуска. Выпуски стоят в общей очереди, чтобы две сборки не выбрали одну версию.

- При слиянии PR в `main` сценарий находит слитый PR по SHA итогового коммита. После успеха на обеих системах он публикует [стабильный релиз](https://github.com/JoJoSatoru06/kitsune-tauri-app/releases) с описанием, двумя пакетами и `SHA256SUMS.txt`.
- При прямом push в `main` пакеты остаются в [Actions](https://github.com/JoJoSatoru06/kitsune-tauri-app/actions/workflows/release.yml).
- Для ручного выпуска откройте **Actions → Kitsune desktop → Run workflow** и выберите `main`. Если у коммита уже есть стабильный тег, повторный запуск только проверит и соберёт пакеты.

Сценарий использует встроенный токен GitHub. Только задание публикации получает право записи. Подпись macOS локальная (ad hoc), без нотариального заверения Apple. Windows-установщик без подписи издателя.

Если GitHub не выделил машину macOS и отменил задание до первого шага, выберите **Re-run failed jobs**. Первый запуск использует машину Intel, повторный — Apple Silicon. Обе собирают приложение для двух архитектур и проверяют их наличие через `lipo`.

### Нумерация

`node scripts/release-version.mjs next --merged` показывает версию для следующего слияния. При исходной версии 0.4.0 и пустом списке тегов первое слияние выпустит 0.4.1. Каждый следующий выпуск увеличивает третью часть последнего стабильного номера. Если в исходниках уже указан более высокий номер, он имеет приоритет над имеющимися тегами. Для первого ручного выпуска берётся версия из исходников.

Команда `node scripts/release-version.mjs apply 0.5.0` синхронизирует версии в `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` и `src-tauri/Cargo.lock`. В CI она меняет только рабочую копию на сборочной машине. Приложение проверяет стабильные релизы с тегом вида `v0.4.1`. Для воспроизводимых сборок задайте одинаковый `SOURCE_DATE_EPOCH` в секундах Unix.

[Архитектура и учебный план](../PLAN.md) · [Справочники и лицензии](sources.md) · [Обзор](../README.md)
