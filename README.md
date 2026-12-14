<p align="center">
  <img src="./extension/icons/icon.svg" width="112" alt="Digital University Studio">
</p>

<h1 align="center">Digital University Studio</h1>

<p align="center">
  Незалежне браузерне розширення та userscript для кастомізації студентських кабінетів українських університетів (ZTU, КАІ, НАУ): Студія тем, Canvas FX, власні шпалери та інструменти студента.
</p>

> **Приватність:** розширення не збирає, не передає і не продає жодних персональних даних. Увесь код працює локально у вашому браузері. Усі шрифти постачаються локально без запитів до Google Fonts.

## Галерея тем

<table>
  <tr>
    <td width="50%">
      <strong>Кібер Токіо (Кібер-дощ FX)</strong><br>
      <img src="./docs/screenshots/theme-cyber-tokyo.png" alt="Кібер Токіо">
    </td>
    <td width="50%">
      <strong>Synthwave 84</strong><br>
      <img src="./docs/screenshots/theme-synthwave.png" alt="Synthwave 84">
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Crimson Netrunner (Нейромережа FX)</strong><br>
      <img src="./docs/screenshots/theme-netrunner-red.png" alt="Crimson Netrunner">
    </td>
    <td width="50%">
      <strong>Cyberpunk 2077 (Night City HUD)</strong><br>
      <img src="./docs/screenshots/theme-cyberpunk-2077.png" alt="Cyberpunk 2077">
    </td>
  </tr>
</table>

<p align="center">
  <strong>Студія тем (40 пресетів, кольори, FX, 2K-шпалери)</strong><br>
  <img src="./docs/screenshots/theme-cyber-tokyo-studio.png" width="85%" alt="Студія тем">
</p>

## Встановлення

| Браузер / платформа | Посилання | Статус / примітка |
| --- | --- | --- |
| **Chrome / Brave / Opera / Vivaldi** | [Chrome Web Store](https://chromewebstore.google.com/detail/kpoglekmlkpmibfnedilkpmlhnigdnfk) | Опубліковано (v1.3.3) - доступно для встановлення |
| **Firefox / Zen / Floorp** | [Firefox Add-ons (AMO)](https://addons.mozilla.org/uk/firefox/addon/digital-university-studio/) | На перевірці, стане доступним після схвалення Mozilla |
| **Firefox (пряме встановлення)** | [GitHub Releases (`du-studio-firefox-v*.xpi`)](https://github.com/sashaustro/digital-university-custom-themes/releases/latest) | Підписаний `.xpi` з автооновленням із GitHub - працює вже зараз |
| **Microsoft Edge** | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/egohammakekkkjpfpnpgebgbgkohpmih) | Опубліковано (v1.3.3) - доступно для встановлення |
| **Userscript (Tampermonkey / Violentmonkey) та Safari** | [GitHub Releases (`du-studio.user.js` / `du-studio-safari-v*.zip`)](https://github.com/sashaustro/digital-university-custom-themes/releases/latest) | Доступно вже зараз |

### Ручне встановлення з GitHub Releases

- **Chrome / Edge / Brave / Opera / Vivaldi / Arc:** розпакуйте `du-studio-chromium-v*.zip` -> `chrome://extensions/` -> Режим розробника -> Завантажити розпаковане.
- **Firefox / Zen / Floorp / LibreWolf / Waterfox:** встановіть підписаний `du-studio-firefox-v*.xpi` напряму з [Releases](https://github.com/sashaustro/digital-university-custom-themes/releases/latest).
- **Safari / Tampermonkey / Violentmonkey:** імпортуйте `du-studio.user.js` або `du-studio-safari-v*.zip`.

## Про підпис, оновлення і перевірку файлів

- **Автоперевірка оновлень із GitHub:** раз на 6 годин розширення перевіряє номер останнього релізу на GitHub (без передачі жодних персональних даних) і показує сповіщення у верхній панелі та в попапі, якщо вийшла нова версія.
- **Firefox (`.xpi`):** підтримує автоматичне підписання через Mozilla Add-ons (AMO) у GitHub Actions та автооновлення через [`updates.json`](updates.json).
- **Userscript (`.user.js`):** підтримує автоматичне оновлення в Tampermonkey / Violentmonkey / Stay через `@updateURL` з останнього релізу.
- **Chrome / Chromium (`.zip` із релізу):** без Chrome Web Store браузер приймає локальне встановлення в режимі розробника (або через Userscript).
- **Перевірка цілісності:** у кожному релізі є `SHA256SUMS.txt` для звірки хешів, а весь вихідний код відкритий у папці [`extension/`](extension/).

## Можливості

- **Студія тем (40+ пресетів):** живий конструктор оформлення з автоматичною перевіркою контрасту **WCAG AA (>= 4.5:1)** для всіх текстових пар.
- **Фонові Canvas FX та шпалери:** 10 оптимізованих ефектів із авто-паузою на неактивній вкладці (`visibilitychange`), обмеженням DPR до 1.5 та повагою до `prefers-reduced-motion`, власні 2K-шпалери й процедурні фони.
- **Інструменти студента:** підрахунок середнього балу (зваженого за кредитами та арифметичного), швидкий пошук і фільтрація індивідуального плану, перемикач формату часу в розкладі (`08:30` в рядок або стовпчик).
- **Швидкий пошук:** комбінації `Ctrl+K` та `/` (поза полями вводу) з можливістю змінити або вимкнути хоткей у налаштуваннях Студії (не перехоплює системний `Ctrl+F`).
- **Мульти-ЗВО архітектура:** вбудована підтримка `cabinet.ztu.edu.ua`, `newcabinet.ztu.edu.ua`, `cabinet.kai.edu.ua`, `cabinet.nau.edu.ua` з легким додаванням нових університетів.

## Розробка та сертифікація якості

Потрібен Node.js 20+ без зовнішніх залежностей:

```bash
npm run certify   # Автоматична сертифікація якості (WCAG, безпека, синтаксис, clean-room)
npm run build     # Збірка пакетів для Chromium, Firefox, Safari та Userscript у dist/
npm run verify    # Повна перевірка + збірка
```

Детальні правила розробки та критерії сертифікації описані в [CONTRIBUTING.md](CONTRIBUTING.md) та [QUALITY_STANDARD.md](QUALITY_STANDARD.md).

## Автоматичний підпис Firefox (.xpi) через AMO API

Для автоматичного підпису self-hosted пакету `du-studio-firefox-vX.Y.Z.xpi` (Unlisted + автооновлення через `updates.json`) у workflow `.github/workflows/release-firefox-sign.yml` додай 2 секрети в репозиторії (`Settings -> Secrets and variables -> Actions -> New repository secret`):

- `AMO_JWT_ISSUER` - JWT issuer (API key) з [addons.mozilla.org/developers/addon/api/key/](https://addons.mozilla.org/developers/addon/api/key/)
- `AMO_JWT_SECRET` - JWT secret з тієї ж сторінки AMO API Credentials

Після додавання секретів підпис запускається автоматично на кожен тег/реліз `v*` або вручну через **Actions -> Sign & Publish Firefox XPI (Unlisted AMO) -> Run workflow** (можна вказати існуючий тег, наприклад `v1.3.3`).

## Авторство та походження

**Digital University Studio** (автор: `@sashaustro`) починався як форк проєкту [The Amazing Digital University](https://github.com/mallardask-ops/The-Amazing-Digital-University) (автор: Шевчук Едуард Леонідович, `@mallar2d`, ліцензія MIT), після чого кодову базу було суттєво переписано та розширено.

Оригінальний внесок `@sashaustro` у **Digital University Studio** (окремо від оригінального проєкту):

- **Студія тем:** 40+ власних пресетів із живим конструктором кольорів та автоматичною перевіркою контрасту WCAG AA (>= 4.5:1).
- **Canvas FX та шпалери:** 10 оптимізованих фонових ефектів (`visibilitychange`, DPR <= 1.5, `prefers-reduced-motion`) і підтримка власних 2K-шпалер.
- **Локальні шрифти:** вбудовані OFL-шрифти без зовнішніх запитів до CDN чи Google Fonts.
- **Мульти-ЗВО архітектура:** розширена підтримка `cabinet.ztu.edu.ua`, `newcabinet.ztu.edu.ua`, `cabinet.kai.edu.ua`, `cabinet.nau.edu.ua`.
- **Графіка, збірка та якість:** власні SVG-іконки, крос-браузерна збірка (Chromium, Firefox із підписом AMO, Safari, Userscript) та система автоматичної сертифікації якості (`scripts/certify.mjs`).

## Зворотний зв’язок

- Баг-репорти та пропозиції: [GitHub Issues](https://github.com/sashaustro/digital-university-custom-themes/issues)
- Telegram автора: [@sashaustro](https://t.me/sashaustro)

## Ліцензія

Код поширюється за ліцензією [MIT](LICENSE) зі збереженням оригінального повідомлення про авторські права проєкту [The Amazing Digital University](https://github.com/mallardask-ops/The-Amazing-Digital-University) (`@mallar2d`) та авторських прав `@sashaustro` на форк, переписаний код і нові модулі.
