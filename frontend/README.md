# Frontend

React + TypeScript + Webpack 5. Node.js 24 и npm 11; nvm не требуется.
Версии зависимостей зафиксированы в `package-lock.json`.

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
npm run format:check
npm run test
```

Jest настроен через SWC, Testing Library, jsdom и моки CSS Modules/SVG.
Тестов пока нет: временно включён `--passWithNoTests`. Тесты добавляются вместе
с пользовательскими сценариями; после этого флаг можно убрать.
`test:watch` запускает наблюдение, `test:coverage` — сбор покрытия.

Husky подключается автоматически после `npm install` или `npm ci`.
Перед коммитом с изменениями в `frontend/` запускаются проверка типов, ESLint,
Prettier, тесты и production-сборка. Коммиты только backend/ML не запускают эти проверки.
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

## Module Federation и FSD

Используется встроенный `webpack.container.ModuleFederationPlugin`.
Настройки — `config/webpack/module-federation.config.ts`.
Имя контейнера — `alfaSmartCredit`; React и React DOM разделяются как singleton.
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

Установлены React Router, TanStack Query и Zustand. Их провайдеры и бизнес-код
добавляются вместе с первым пользовательским сценарием.

## Источники

- [Webpack: производительность](https://webpack.js.org/guides/build-performance/)
- [SWC loader](https://swc.rs/docs/usage/swc-loader)
- [Module Federation](https://webpack.js.org/plugins/module-federation-plugin/)
- [FSD: слои](https://feature-sliced.design/docs/reference/layers)

- [Husky: настройка для frontend в подкаталоге](https://typicode.github.io/husky/how-to.html#project-not-in-git-root-directory)
