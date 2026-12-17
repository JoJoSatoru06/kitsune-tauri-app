# Источники и лицензии

Японские чтения, школьные уровни и число черт взяты из [KANJIDIC2](https://www.edrdg.org/kanjidic/kanjidic2_dtdh.html). Уровни 1–6 и 8 задают выборку из 2 136 знаков по [таблице дзёё](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/pdf/joyokanjihyo_20101130.pdf). Японские написания и чтения слов взяты из [JMdict](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html) © Electronic Dictionary Research and Development Group через [jmdict-simplified](https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261215195728). Для каталога частых слов выбрано по одному основному написанию из [JMdict-common](https://github.com/scriptin/jmdict-simplified#full-common-only-with-examples-and-language-specific-versions). После нормализации NFKC одинаковые написания объединены. Для некоторых слов изменён порядок чтений. Учебные переводы, примеры стартовых карточек и подборка для общения составлены для Kitsune.

Адаптированные данные `public/kanji.json`, `public/words.json` и `public/index.json` распространяются по [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Условия EDRDG](https://www.edrdg.org/edrdg/licence.html), документация, лицензии шрифтов и shadcn/ui включены в папку `licenses`.

Русские значения для слов получены из JMdict-rus по идентификатору словарной статьи и дополнены учебными переводами. Для кандзи используется отдельный набор русских значений Kitsune. На неанглийские переводные материалы действуют отдельные условия. Перед распространением этого локального пакета требуется уточнить разрешения у составителей по [пункту 6 условий EDRDG](https://www.edrdg.org/edrdg/licence.html). Официальная таблица дзёё задаёт список знаков. JMdict-common представляет редакционную выборку словарного проекта. Для грамматики ориентиром служили [материалы Irodori Японского фонда](https://www.irodori.jpf.go.jp/en/resources.html). Объяснения и задания написаны для Kitsune.

Примеры [Tatoeba](https://tatoeba.org/en/downloads) сопровождаются именами участников и номерами исходных предложений. Лицензия [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). Адрес текста — `https://tatoeba.org/en/sentences/show/НОМЕР`. Из 17 632 пар в файле примеров 11 959 связаны напрямую и 5 673 через общую английскую фразу. Косвенные соответствия отмечены отдельно. Они могут отличаться по смыслу. Подбор примеров автоматизирован, полная редакторская проверка не проводилась.

У каждого кандзи в каталоге есть не менее двух слов с чтением и переводом. Из 2 136 знаков у 1 771 есть обе разновидности чтения, у 359 только онъёми и у 6 только кунъёми по данным KANJIDIC2. У слов есть не менее двух примеров для каждого варианта. По основному значению 10 030 написаний имеют два готовых примера или словарных сочетания, у 3 986 один дополнен моделью и у 8 476 оба примера показывают типовую учебную конструкцию. Такие примеры помечены «Учебная модель». Для каждой из 160 разговорных единиц подготовлены два примера.

## Обновление справочников

Для обычной сборки достаточно каталога `public`. Для регенерации распакуйте четыре файла указанного выпуска в `.build`, включая `jmdict-rus-3.6.2.json`. Из [экспортов Tatoeba](https://downloads.tatoeba.org/exports/per_language/) положите в `.build/tatoeba` файлы `jpn-rus_links`, `jpn-eng_links`, `jpn_sentences_detailed`, `rus-eng_links` и `rus_sentences_detailed` с расширением `.tsv.bz2`. В новой выгрузке состав примеров может отличаться. Сохраняйте `public/kanji-ru.json` и авторские данные `scripts/data`. В активированном окружении выполните следующие команды.

```sh
node scripts/readings.mjs .build/kanjidic2-en-3.6.2.json .build/jmdict-eng-3.6.2.json .build/jmdict-eng-common-3.6.2.json
python -m pip install Janome==0.5.0
python scripts/tatoeba.py .build/tatoeba
node scripts/study.mjs
npm test
```

Исходный знак студии «КИЦУНЭ» предоставлен пользователем и сохранён в настройках. В новой иконке на белом фоне использованы мотивы лисы и солнца. Исходник находится в `design/kitsune.png`.

[К обзору проекта](../README.md)
