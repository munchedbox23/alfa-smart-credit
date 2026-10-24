# Frontend

React + TypeScript + Webpack 5. UI — Alfa Core, стили компонентов — styled-components. Node.js 24 и npm 11; nvm не требуется.
Версии зависимостей зафиксированы в `package-lock.json`.
Версия npm указана в `packageManager` файла `package.json` (`npm@11.6.2`);
CI устанавливает её перед `npm ci`, чтобы использовать ту же версию, что и локально.

## Запуск

```bash
cd frontend
npm ci
npm run dev
```

Приложение открывается на `http://localhost:3001`. Настройки уже имеют значения
по умолчанию; при необходимости переопределите их в локальном `.env`.
`API_URL` — адрес API в браузере (по умолчанию `/api`), `API_PROXY_TARGET` — адрес Go
для dev-прокси. Префикс `/api` сохраняется при проксировании.
В браузер передаются только явно объявленные `__IS_DEV__` и `__API_URL__`.

```bash
npm run build          # production в build/
npm run build:dev      # development без запуска сервера
npm run build:analyze  # build/bundle-report.html
npm run typecheck
npm run lint
npm run lint:styles
npm run lint:styles:fix # автоматическое исправление стилей
npm run format:check
npm run test
```

Jest настроен через SWC, Testing Library, jsdom и моки CSS Modules/SVG.
Тестовых файлов пока нет, поэтому временно включён `--passWithNoTests`.
После добавления тестов этот флаг можно убрать.
`test:watch` запускает наблюдение, `test:coverage` — сбор покрытия.

Husky подключается автоматически после `npm install` или `npm ci`.
Перед коммитом с изменениями в `frontend/` запускаются проверка типов, ESLint,
Stylelint, Prettier, тесты и production-сборка. Коммиты только backend/ML не запускают эти проверки.
Для запуска всего набора вручную используйте `make frontend-check` из корня репозитория.
В CI выполняется та же команда; установка Git hooks отключена через `HUSKY=0`.
Настройки приложения, тестов и сборки объединены в одном `tsconfig.json`.

## Сборка и обновления

- SWC компилирует TS/TSX. Проверка типов работает отдельно и не блокирует
  HMR в development; в production ошибки типов останавливают сборку.
- React Fast Refresh обновляет компоненты без потери состояния, когда это возможно.
- Файловый кэш лежит в `node_modules/.cache/webpack`; dev-сборка без минификации
  и production-оптимизаций, CSS обновляется через `style-loader`.
- Production извлекает и минифицирует CSS и JS, использует content hash.
- CSS Modules: `*.module.css`; SVG-компонент: `import Icon from "./icon.svg"`;
  URL файла: `import iconUrl from "./icon.svg?url"`.
- Алиасы Webpack, TypeScript и Jest: `@/*`, `@app`, `@pages`, `@widgets`,
  `@features`, `@entities`, `@shared` и их вложенные пути.

## Стили и токены Alfa Core

Stylelint настроен в `stylelint.config.mjs` на основе `stylelint-config-standard`.
Проверяются CSS и стили внутри JS/TS/JSX/TSX в `src/`. Для tagged template literals
используется `postcss-styled-syntax` через `overrides`, для `.css` — обычный CSS-парсер.
Команда `npm run lint:styles` выполняет проверку, `npm run lint:styles:fix` — доступные
автоисправления. Форматирование остаётся задачей Prettier. Stylelint также запускается
в Husky и через `make frontend-check`, который используется в CI.
Последовательные fallback-декларации с разным синтаксисом (`100vh` → `100dvh`) разрешены,
остальные дубликаты проверяются. Для `-webkit-text-size-adjust` оставлено точечное исключение.
Медиазапросы записываем в современном виде: `@media (width <= 767px)`.

Общие стили подключаются один раз в `src/bootstrap.tsx` через `app/styles/index.css`:

- `reset.css` — box sizing, сброс отступов, наследование шрифта форм и базовые правила медиа.
  Маркеры обычных списков и нативные состояния полей сохраняются; клавиатурный фокус видим.
- `variables/variables.css` — импорты из `@alfalab/core-components-vars` и настройки приложения.
  Цвета, отступы, радиусы и тени используем из пакета напрямую.
- `index.css` — светлая тема, фон, цвет текста, базовый шрифт, ссылки и высота корня.

```css
.card {
  padding: var(--gap-24);
  border-radius: var(--border-radius-24);
  background: var(--color-light-base-bg-secondary);
  color: var(--color-light-text-primary);
  box-shadow: var(--shadow-xs);
}
```

Для отступов и радиусов используем числовые токены (`--gap-16`, `--border-radius-12`):
старые имена вроде `--gap-m` и `--border-radius-m` помечены в пакете как устаревшие.
Локальные переменные имеют префикс `--app-`; сейчас это размер текста, межстрочный интервал,
максимальная ширина контента и отступ страницы. Новые добавляем по необходимости.

Подключены готовые CSS-переменные. `typography.css` и `mixins.css` содержат PostCSS-миксины:
без соответствующего PostCSS-пайплайна их не используем. Подключены отдельные React-пакеты Core: Button, Input, Spinner и Typography.
Остальные компоненты подключаем по мере появления экранов.
Сейчас используется системный стек шрифтов из Core; фирменные файлы шрифтов не загружаются.

Глобальный reset подключён в standalone bootstrap. Будущие Module Federation адаптеры
не должны импортировать bootstrap: подключение токенов и базовых стилей согласуем с host.

## Маршрутизация

Используется Data Router из установленного React Router 7. Конфигурация находится
в `app/router/router-config.tsx`, адреса — в `app/router/lib/router-paths.ts` (`ROUTER_PATHS`),
идентификаторы — в `shared/types.ts` (`PagesEnums`).

| Адрес            | Страница                           |
| ---------------- | ---------------------------------- |
| `/`              | Лендинг                            |
| `/cabinet`       | Кабинет предпринимателя            |
| `/bank`          | Кабинет сотрудника банка           |
| Остальные адреса | Страница 404 со ссылкой на главную |

Лендинг содержит витрину продуктов, кредитный калькулятор, блок ассистента, этапы оформления и FAQ.
Страницы кабинетов пока ограничены заголовками. Проверки сессии и ролей ещё не подключены:
маршруты кабинетов доступны напрямую. Авторизацию добавим на основании API бэкенда.

Структура роутера:

```text
app/router/
  lib/
    index.ts
    router-paths.ts
  ui/
    auth-guard.tsx
    protected-route.tsx
    route-error-boundary.tsx
    route-loading.tsx
  index.ts
  router-config.tsx
```

`AuthGuard` принимает `status` (`loading`, `authenticated`, `anonymous`): показывает ожидание,
пропускает пользователя или перенаправляет на `redirectTo` (по умолчанию на главную).
Исходный адрес, включая query и hash, сохраняется в `location.state.from`.
`ProtectedRoute` дополнительно принимает `role` и список `allowedRoles`; пустой список
не разрешает доступ никому. Оба компонента поддерживают `children` и вложенные маршруты через Outlet.
Они экспортируются из `app/router`, но пока не включены в маршруты кабинетов: на фронте
ещё нет источника состояния сессии. Проверку прав на стороне API выполняет бэкенд.

`app/layouts` содержит оболочки публичных страниц и кабинетов.
Страница 404 и sidebar получают адреса через props, сохраняя направление зависимостей FSD:
нижние слои не импортируют слой App.

Каждая страница загружается отдельным `route.lazy` через публичный API своего FSD-среза.
Общего `pages/index.ts` нет. Начальная загрузка и переходы показывают статус загрузки,
ошибки загрузки и рендера страниц обрабатываются вложенными маршрутными `ErrorBoundary`.
Их уровень находится ниже layout, поэтому ошибка страницы сохраняет шапку и меню.
Для ошибки самого layout есть корневой обработчик роутера.

Роутер создаётся один раз в `bootstrap.tsx` через `createAppRouter()` и передаётся в `AppRoot`.
`AppProviders` находится выше `RouterProvider`, поэтому обычные переходы сохраняют QueryClient.
Импорт `AppRoot` и фабрики не создаёт роутер и не подписывается на историю браузера.
Для запуска под URL-префиксом можно вызвать `createAppRouter("/credit")`.

Для будущего Module Federation-адаптера можно передать собственный совместимый data router,
например `createMemoryRouter(appRoutes)`, и согласовать навигацию с host.
Добавлять вложенный BrowserRouter внутрь уже управляемого host деревa не требуется.
В production прямые ссылки требуют SPA fallback на `index.html`; API и ассеты обслуживаются
своими правилами. В webpack-dev-server fallback уже настроен.
HTML использует корневые адреса входных скриптов, чтобы вложенные URL открывались напрямую.
Runtime `publicPath: "auto"` сохранён: чанки загружаются с адреса самого фронтенда.

## Layouts и обработка ошибок

```text
app/layouts/
  main-layout/
    main-layout.tsx
    styles.ts
  public-layout/
    public-layout.tsx
    styles.ts
  route-content.tsx
  index.ts
```

- `PublicLayout` — header, область страницы и footer для лендинга и 404.
- `MainLayout` — sidebar, header и область страницы для обоих кабинетов.
  Заголовок и пункты навигации передаются из конфигурации маршрутов;
  sidebar находится в `widgets/sidebar` и не определяет права пользователя.
- `RouteContent` — Outlet, ожидание навигации через `useNavigation` и Suspense
  для будущих React.lazy-компонентов внутри страниц. `route.lazy` обслуживается Data Router.

`AuthLayout` добавим при появлении отдельного экрана входа. Layout отвечает за оформление;
`AuthGuard` и `ProtectedRoute` — за доступ. Пустой `app/store` пока не создаём:
общее состояние интерфейса добавим вместе с его потребителями.

Компонентные стили находятся в `styles.ts` и используют `styled-components` с CSS-токенами Core.
Глобальные reset и переменные остаются в CSS. Цвета и типографику в JS-тему не дублируем;
отдельный ThemeProvider для текущей светлой темы не требуется. Служебные styling props
пишем с `$` (например, `$fullPage`), чтобы они не попадали в DOM.

Общий `ErrorFallback` в `shared/ui/error-fallback` оформлен на Button и Typography из Core,
адаптируется к узким экранам и не показывает пользователю технические подробности ошибки.
`PageLoader` использует Spinner из Core, а текст ожидания доступен через `role="status"`.

`AppErrorBoundary` из `react-error-boundary` оборачивает провайдеры и RouterProvider:
он защищает от ошибок рендера вне маршрутных обработчиков. «Попробовать снова» сбрасывает
React boundary и повторяет рендер без принудительной перезагрузки. «На главную» на этом
уровне выполняет полную навигацию с учётом basename, поскольку сам роутер мог сломаться.

Маршрутные обработчики используют тот же fallback. Внутри исправного роутера переход
на главную выполняется без перезагрузки. «Обновить страницу» перезагружает приложение:
это позволяет заново запросить ассеты после ошибки загрузки lazy-чанка.
Ошибки API и обработчиков событий требуют своей обработки; React boundary не перехватывает
произвольные отклонённые Promise и не заменяет состояния ошибок TanStack Query.

## Module Federation и FSD

Используется встроенный `webpack.container.ModuleFederationPlugin`.
Настройки — `config/webpack/module-federation.config.ts`.
Имя контейнера — `alfaSmartCredit`; React и React DOM разделяются как singleton.
`styled-components` также разделяется как singleton, чтобы не создавать несколько
независимых экземпляров библиотеки стилей при встраивании в host.
Асинхронная граница `index.tsx → bootstrap.tsx` нужна для инициализации shared-модулей.
`publicPath: "auto"` позволяет загружать чанки с адреса самого фронтенда.

`src/app/exposes/` оставлена пустой, кроме `.gitkeep`. Это сегмент слоя App,
содержащий будущие адаптеры для хоста: они собирают страницы и провайдеры,
принимают согласованные параметры и используют публичные API нижних слоёв FSD.
Отдельного слоя FSD `exposes` не создаём.

После появления настоящего модуля добавьте его в `federationExposes`, например:

```ts
export const federationExposes: Record<string, string> = {
  "./Landing": "./src/app/exposes/landing",
};
```

Сейчас `exposes` пуст, поэтому Webpack не выпускает `remoteEntry.js`.
Он появится после регистрации первого существующего экспорта.
Не добавляйте несуществующие пути или общие `eager: true` shared-зависимости.
Контракты авторизации, навигации и окружения хоста согласуем перед созданием адаптеров.

## Провайдеры и состояние

`AppRoot` подключает `AppErrorBoundary` и `AppProviders` из `app/providers`.
`AppProviders` подключает `QueryProvider`.
Каждый экземпляр провайдера создаёт свой `QueryClient` через ленивый `useState`:
клиент сохраняется при повторных рендерах, кэши разных экземпляров приложения изолированы.
Глобального singleton-клиента нет. Клиент доступен через `useQueryClient()` из TanStack Query.

Настройки по умолчанию:

- `staleTime: 30_000` — данные считаются свежими 30 секунд.
- `retry: 1` для запросов — один повтор после ошибки.
- `retry: false` для мутаций — автоматические повторы отключены.

Поведение обновления при фокусе и восстановлении сети, а также очистка неактивного кэша
остаются стандартными для TanStack Query. Настройки можно переопределять для отдельных
запросов и мутаций; обновление данных после изменений выполняем через инвалидацию ключей.

Будущие Module Federation адаптеры могут использовать `AppProviders` без импорта bootstrap.
Запросы и их ключи размещаем рядом с соответствующей сущностью или функциональностью.
Данные API храним в TanStack Query, клиентское состояние — в Zustand рядом с его потребителем.
Маршрутизация подключена через отдельный RouterProvider внутри AppProviders.
Первый Zustand-store добавим вместе с реальным клиентским состоянием.
Code splitting работает через `route.lazy`, без предварительной регистрации feature-store
в корневом провайдере.

## Источники

- [Webpack: производительность](https://webpack.js.org/guides/build-performance/)
- [SWC loader](https://swc.rs/docs/usage/swc-loader)
- [Module Federation](https://webpack.js.org/plugins/module-federation-plugin/)
- [FSD: слои](https://feature-sliced.design/docs/reference/layers)

- [Husky: настройка для frontend в подкаталоге](https://typicode.github.io/husky/how-to.html#project-not-in-git-root-directory)
