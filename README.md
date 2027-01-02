# Skvoz Jump

[**Играть на GitHub Pages**](https://kriosad.github.io/skvoz-jump/) · [Репозиторий](https://github.com/kriosad/skvoz-jump)

[![Skvoz Jump — выше неваляшек!](assets/Preview/cover.png)](https://kriosad.github.io/skvoz-jump/)

Прыгай в папахе по тетрадному листу. Уходи за край экрана, чтобы появиться с другой стороны. Зелёная платформа выдержит сколько угодно прыжков, коричневая рассыплется после первого. Голубая пружина с короной подбросит выше. Берегись неваляшек с красными штрихами!

| Действие | Компьютер | Телефон |
| --- | --- | --- |
| Старт или повтор | Пробел, Enter или кнопка | Кнопка на экране |
| Движение | ← / → или A / D | Удерживай левую или правую половину поля. Можно вести палец через середину |
| Пауза | P | Кнопка паузы |
| Звук | M | Динамик |

За высоту начисляются очки, каждая звезда даёт ещё **25**. Личные максимумы очков и звёзд хранятся отдельно в localStorage этого сайта и профиля браузера. При запрете хранения рекорды действуют до закрытия или перезагрузки вкладки.

## Бросить вызов

После забега нажми **«Бросить вызов»**. На телефоне откроется системное меню, если оно доступно. Иначе игра скопирует ссылку или покажет её для копирования вручную. Друг увидит цель. Для победы нужно набрать строго больше очков. «Ещё раз» повторяет трассу, «Новая трасса» запускает случайную.

Ссылка содержит версию генератора, номер трассы и результат. Она воспроизводит платформы, пружины, звёзды и патрули. Игрок управляет героем сам. Декоративные рисунки могут отличаться. Счёт в ссылке можно изменить, серверной проверки и общей таблицы нет. Для отправки другу используй опубликованный сайт, localhost доступен только на своём устройстве.

[![Меню на компьютере](assets/Preview/screenshot.jpg)](https://kriosad.github.io/skvoz-jump/)

<p align="center">
  <img src="assets/Preview/challenge.png" width="30%" alt="Вызов друга">
  <img src="assets/Preview/mobile.png" width="30%" alt="Прыжок на телефоне">
  <img src="assets/Preview/result.png" width="30%" alt="Результат забега">
</p>

## Запуск и проверка

Из корня проекта с Node.js 22.13+ запусти `node tools/serve.mjs` и открой [локальную игру](http://127.0.0.1:8000/skvoz-jump/). Остановка сервера — Ctrl+C. Игра работает без npm и внешних CDN.

Для браузерных тестов нужен установленный Edge и dev-зависимость Playwright Core. В свежем клоне выполни `npm ci`. Для установленного Chrome можно задать в PowerShell `$env:BROWSER_CHANNEL = "chrome"`.

**Полная проверка одной командой**

```sh
node tools/check.mjs
```

Команда запускает модульные тесты, симулирует 400 трасс по 150 рядов с задержкой реакции 150 мс, собирает статические файлы в `dist/`, проверяет метаданные и открывает сборку в Chromium по пути `/skvoz-jump/`. Скриншоты сохраняются в `test-results/`. Мобильная проверка использует эмуляцию касаний. Системная отправка подменена тестовым обработчиком. Для быстрой проверки без браузера запусти `node --test tools/*.test.mjs`.

## Авторы и материалы

- За основу взят [проект Emad Khezri](https://github.com/emadkhezri/doodle-jump-clone-in-phaser). [Phaser 3.60.0, MIT](src/lib/PHASER-LICENSE.md).
- Kenney Vleugels, [Jumper Pack](https://kenney.nl/assets/jumper-pack) и [Digital Audio](https://kenney.nl/assets/digital-audio), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- [Pangolin](assets/fonts/Pangolin-OFL.txt) и [Russo One](assets/fonts/RussoOne-OFL.txt) распространяются по SIL Open Font License.
- Герой, неваляшка, рисунки и прежняя музыка — из `assets/Skvoz/`. Для музыки отдельная лицензия в истории проекта не указана. Новая векторная графика — в `assets/ink/`. Пересобрать обложку и иконку можно командой `node tools/preview.mjs`.
- На ритм игры повлияли [интервью авторов Doodle Jump](https://www.pocketgamer.biz/bouncing-ever-upwards-the-making-of-doodle-jump/) и [разбор прыжка по видео](https://dragonflytraining.wordpress.com/2014/10/21/how-high-does-doodle-jump/). Мемные отсылки — [АУФ](https://the-flow.ru/news/sqwoz-bab-auf) и [коллекционные неваляшки](https://bandlink.media/spotlight/sqwozbab).
