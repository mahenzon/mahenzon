# mahenzon.ru

Лендинг на Astro. Нужен Node.js 24.x (от 24.16).

```sh
npm ci
npm run dev
```

`npm run verify` проверяет типы и стиль кода, запускает тесты и собирает сайт в `dist/`. Посмотреть сборку можно через `npm run preview`.

## Где править

- [Обо мне](src/content/about.md) — текст в Markdown.
- [Из недавнего](src/content/contributions.yaml) — добавляйте новые PR в начало списка.
- [Мои проекты](src/content/projects.yaml) — идентификаторы из каталога в порядке показа. [Интерактивные обложки](src/content/project-previews.yaml) настраиваются отдельно.
- [Контакты](src/content/contacts.yaml) — почта, соцсети и «Мои каналы». Список «Все ссылки» редактируется в [Taplink](https://taplink.cc/mahenzon).
- [Шапка и метаданные](src/pages/index.astro) — имя, описание и карточки для соцсетей.

## Как обновить проекты

Чтобы добавить или вернуть проект, нужен локальный каталог в `../suren-catalogue`. Другой путь можно задать через `CATALOGUE_DIR`.

После правки списка запустите `npm run verify`. Вместе со списком закоммитьте изменения в [catalogue.json](src/generated/catalogue.json) и [обложках](public/assets/img/projects/) (`catalogue-*`), включая удаления. В CI сборка использует эти файлы.

## Публикация

После каждого пуша в `master` [GitHub Actions](.github/workflows/pages.yaml) запускает `npm run verify` и при успехе публикует сайт на [mahenzon.ru](https://mahenzon.ru/). Для PR в `master` выполняются только проверки.

Для повторной публикации откройте [Check landing page](https://github.com/mahenzon/mahenzon/actions/workflows/pages.yaml) → **Run workflow**, выберите `master` и отметьте **Publish the verified master build to mahenzon.ru**.
