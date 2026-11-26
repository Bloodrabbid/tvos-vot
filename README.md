# tvos-vot

Закадровый перевод Яндекса (VOT) для YouTube на Apple TV. Скрипт подгружается
в приложение YouTube для tvOS, пропатченное [MuTube](https://github.com/Exaphis/mutube),
и работает без своего сервера: ходит к Яндексу через публичный VOT Worker,
mp3 декодирует на чистом JS и играет через AudioContext поверх приглушённого оригинала.

Модуль перевода взят из [youtube-webos-vot](https://github.com/DjVreditel/youtube-webos-vot)
(GPL-3.0, версия в `UPSTREAM.txt`). Что изменено для Apple TV:

- `src/config.ts` — настройки в localStorage вместо config.js из youtube-webos;
- `src/main.ts` — панель открывается удержанием Play/Pause или нажатием на тачпад пульта;
- `src/vot/hmac-sha256.js` — подпись запросов без WebCrypto, его нет в Cobalt на tvOS.

Сборка: `npm install && node build.mjs` → `dist/vot.js`. Тесты: `node --test tests/hmac.test.mjs`.
