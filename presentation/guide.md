---
marp: true
theme: mai08
paginate: true
lang: ru
title: Гид первокурсника института № 8 МАИ
---

<!-- _class: lead -->
<!-- _paginate: false -->

<div class="brand">МАИ <b>08</b></div>

# Гид<br>первокурсника

<div class="base intro"><a href="https://mai.tailshub.ru/"><img class="qr" src="assets/qr-08.png" alt="Открыть гид первокурсника"></a><span>Институт № 8<br>«Компьютерные науки»</span></div>

![IT-пространство МАИ](assets/mai-it-space.webp)

<!-- Фото: пресс-служба МАИ, архив. https://mai.ru/press/news/detail.php?ID=168752 -->

---

Задача и аудитория

<div class="heroType">Первая пара в ГУК.<br><em>Где это и как туда попасть?</em></div>
<div class="cols">
<div><h3>До поступления</h3>Абитуриенту важно понять, где проходят занятия и как добраться до кампуса.</div>
<div><h3>После зачисления</h3>Первокурсник видит корпус в расписании. Чтобы найти его на местности, нужна ещё и карта.</div>
</div>

<!-- Это пример задачи, а не цитата участника исследования. Цель гида: связать сервисы МАИ с ситуациями первого курса на одной странице. -->

---

Аналоги на сайте МАИ

## Как устроены сервисы МАИ

<div class="cols">
<figure><img src="assets/sched.png"><figcaption><a href="https://mai.ru/education/studies/schedule/">Расписание</a><br>Студент выбирает институт и курс, чтобы найти занятия своей группы.</figcaption></figure>
<figure><img src="assets/housing.png"><figcaption><a href="https://mai.ru/campus/locations/dormitory/dorms/">Общежития</a><br>Тематическое меню ведёт к правилам заселения, документам и стоимости.</figcaption></figure>
</div>
<div class="base">Гид собирает ссылки на одной странице. Расписание и правила заселения обновляет МАИ.</div>

---

Исследование содержания

## Как попасть в чат курса?

<div class="rows">
<div><strong>План страницы</strong><span>Дать прямую ссылку на чат рядом с расписанием и LMS.</span></div>
<div><strong>Проверка источников</strong><span>Для каждого набора нужно своё приглашение. Общую ссылку подтвердить не удалось.</span></div>
<div><strong>На сайте</strong><span>«Чат курса» ведёт к инструкции. За приглашением можно обратиться к куратору или начальнику курса.</span></div>
</div>
<div class="base"><img src="assets/chat.png"></div>

<!-- Основание: mai8-content-outline.md, mai8-verification.md (R-38), раздел «Цифровые сервисы». Контакт можно проверить у института. -->

---

<!-- _class: purple -->

Архитектура страницы

## Два пути к ответу

<div class="cols center">
<div><h3>Знаю сервис</h3>С первого экрана перехожу в расписание, личный кабинет или LMS.<br><br><h3>Ищу по задаче</h3>За учебными лицензиями иду в «Сервисы» и раскрываю «Студенческие бонусы». За ответом на вопрос об учёбе открываю FAQ.</div>
<div class="rows"><div><strong>01</strong>Цифровые сервисы</div><div><strong>02</strong>Карта кампуса</div><div><strong>03</strong>Общежития</div><div><strong>04</strong>Стипендии и льготы</div><div><strong>05</strong>Физкультура и спорт</div><div><strong>06</strong>Студенческая жизнь</div><div><strong>07</strong>Частые вопросы</div></div>
</div>

---

Визуальный референс

## От анонсов к повседневным задачам

<div class="cols">
<figure><img src="assets/ref.png"><figcaption><a href="https://priem.mai.ru/">Приёмная комиссия МАИ</a><br>Крупный баннер слева выделяет событие. Справа собраны другие анонсы.</figcaption></figure>
<figure><img src="assets/guide.png"><figcaption><strong>Гид первокурсника</strong><br>Та же асимметрия и округлые модули. Вместо смены анонсов у каждого сервиса своё место.</figcaption></figure>
</div>

---

Графическая система

## Один шрифт, разные уровни чтения

<div class="cols center">
<div><div style="font-size:112px;line-height:1.1;letter-spacing:-.07em;font-weight:800">Manrope</div><div class="sub">Аа Бб Вв &nbsp; № 8 &nbsp; 0123456789</div></div>
<div><p><strong>800 · Заголовки</strong><br>Жирный шрифт выделяет названия разделов при прокрутке.</p><p><strong>500 · Основной текст</strong><br>В одном начертании набраны кириллица, номера аудиторий и латинские названия сервисов.</p></div>
</div>
<div class="swatches"><span>Активный фильтр</span><span>Ссылка на LMS</span><span>Фон карточки</span><span>Текст на фото</span></div>

<!-- Цвета взяты из переменных accent, mint, surface и night в src/style.css. Вопрос о выборе гарнитуры: у Manrope есть кириллица и переменные веса; условия распространения ALS Sirius из референса не подтверждены. -->

---

<!-- _class: dark -->

Первый экран · Версия для компьютера

<div class="screen"><img src="assets/guide.png"></div>
<div class="base">Под названиями сервисов указано, что внутри: в LMS ищут курсы, в личном кабинете справки.</div>

---

Композиция и внимание

## Как найти расписание

<div class="cols center reverse">
<div><p><strong>Масштаб</strong><br>«Расписание» занимает широкий верхний модуль. В узкой колонке справа стоят LMS и чат.</p><p><strong>Близость</strong><br>Подпись «Пары и сессия» стоит под названием. Общий фон связывает их в одну ссылку.</p><p><strong>Направление стрелки</strong><br>По диагонали открывается сайт МАИ с выбором группы. Вниз идёт переход к инструкции на этой же странице.</p></div>
<figure><img src="assets/quick.png"></figure>
</div>

<!-- Нажатие «Расписание» открывает mai.ru/education/studies/schedule/. Там выбирают институт, курс и нажимают «Отобразить». -->

---

Цифровые сервисы

## Студенческие бонусы

<img src="assets/closed.png" style="margin-bottom:30px">
<div class="cols center">
<div><p>В меню выбираем <strong>«Сервисы»</strong> и раскрываем строку под основными сервисами МАИ.</p><p>В блоке <strong>GitHub Education</strong> указано, как подтвердить обучение. Ссылка «Student Developer Pack» ведёт на страницу программы GitHub.</p></div>
<figure><img src="assets/bonus.png"></figure>
</div>

<!-- Пять групп: GitHub Education, среды разработки и анализ кода, базы данных и ML, веб-разработка и тестирование, конспекты и проекты. Условия зависят от сервиса и региона. -->

---

<!-- _class: dark mapview -->

Карта кампуса · Фильтр «Транспорт»

![Транспортные ориентиры на карте кампуса](assets/transport.png)

<div class="base">Выбираем «Транспорт». Стрелки указывают направления к метро «Войковская» и «Сокол».</div>

---

<!-- _class: dark mapview -->

Карта кампуса · Фильтр «Поесть»

![Места питания на карте МАИ](assets/eat.png)

<div class="base">Переключаемся на «Поесть». На карте появляются кафе и столовые. «Все» возвращает общий вид.</div>

---

Поиск на карте

## У ГУК несколько зон

<div class="cols" style="grid-template-columns:330px 720px;justify-content:space-between">
<figure><img src="assets/results.png"><figcaption>Вводим «ГУК». Поиск показывает зоны и адреса.</figcaption></figure>
<figure><img src="assets/place.png"><figcaption>Выбираем «ГУК · зона В». Карта приближает здание и выделяет его фиолетовым.</figcaption></figure>
</div>

---

Пешая навигация

## Из зоны В в корпус 2

<div class="cols center" style="grid-template-columns:308px 1fr;gap:26px">
<div><p>В карточке зоны В нажимаем <strong>«Отсюда»</strong>.</p><p>В поиске выбираем <strong>«Корпус 2»</strong>.</p><p>Карта строит путь по дорожкам. Флажок «Есть пропуск МАИ» оставляем снятым.</p></div>
<figure><img src="assets/route.png"></figure>
</div>

<!-- На снимке флажок снят. Расстояние относится к дорожкам, отступы от них до зданий указаны отдельно. Источник геоданных: © OpenStreetMap contributors. -->

---

Сценарий · Частые вопросы

## К кому обратиться по учёбе?

<div class="cols center">
<figure><img src="assets/faq.png"></figure>
<div><p>В меню выбираем <strong>FAQ</strong>. В разделе «Учёба» нажимаем на первый вопрос.</p><p>Ответ раскрывается под строкой. Из него можно перейти к контактам института или написать начальнику курса.</p><p><strong>Ритм списка</strong><br>Повторяющиеся строки удобно просматривать. Цвет и поворот стрелки отмечают открытый ответ.</p></div>
</div>

---

<!-- _class: dark -->

Мобильная версия · 390 px

## Что остаётся<br>на виду

<div style="width:450px;margin-top:85px"><p>Быстрые ссылки стоят в два ряда под фотографией. Расписание по-прежнему слева вверху.</p><p>Кнопка <strong>«Меню»</strong> открывает список разделов поверх страницы. Выбор <strong>«Карта»</strong> переносит к кнопке «Открыть 3D-карту».</p></div>
<div class="phones"><img src="assets/phone.png"><img src="assets/menu.png"></div>

---

Прошли три сценария на готовом сайте

## Проверка пользовательских сценариев

<div class="rows checks">
<div><strong>Задача</strong><strong>Действия</strong><strong>Результат</strong></div>
<div><b>Найти расписание группы</b><span>В «Расписании» выбрали институт № 8, первый курс и группу М8О-101БВ-26.</span><span>Нашли пару: математический анализ в 10:45, ГУК Б-460.</span></div>
<div><b>Проложить путь до корпуса 2</b><span>На карте выбрали зону В ГУК, нажали «Отсюда» и указали корпус 2.</span><span>Карта показала маршрут без пропуска. Время в пути около 21 минуты.</span></div>
<div><b>Узнать условия GitHub Education</b><span>В «Сервисах» раскрыли «Студенческие бонусы».</span><span>Для подтверждения подойдёт почта МАИ или студенческий билет.</span></div>
</div>

---

Команда проекта

## Индивидуальный вклад

<div class="team">
<div><strong>Фокин Леонид</strong><span>Проектирование и разработка интерфейса, адаптивная вёрстка, визуальная система</span></div>
<div><strong>Ермеков Георгий</strong><span>Разработка 3D-карты кампуса, поиска, фильтров и пеших маршрутов</span></div>
<div><strong>Кауров Данил</strong><span>Подготовка и визуальное оформление итоговой презентации</span></div>
<div><strong>Тутаев Владимир</strong><span>Концепция проекта, сбор и систематизация материалов для гида</span></div>
<div><strong>Ногаев Тимур</strong><span>Тестирование функциональности сайта, анализ пользовательского опыта и оценка удобства навигации</span></div>
</div>

---

<!-- _class: purple closing -->
<!-- _paginate: false -->

<div class="brand">МАИ <b>08</b></div>
<div class="heroType">От расписания<br>до нужного корпуса</div>
<a href="https://mai.tailshub.ru/"><img class="qr" src="assets/qr-08.png" alt="Открыть гид первокурсника"></a>
