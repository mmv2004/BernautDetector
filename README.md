# Инструкция по запуску проекта "Выгорание.рф" в PyCharm

Это руководство поможет вам развернуть проект на локальном компьютере с нуля.

---

## 1. Подготовка (Что нужно скачать и установить)

### 1.1. Python
Убедитесь, что у вас установлен **Python 3.10** или **3.11**.
- **Где скачать:** [python.org](https://www.python.org/downloads/)
- **Как проверить:** В терминале введите `python --version`.

### 1.2. PyCharm
Рекомендуется версия **Professional** (для поддержки Django), но подойдет и **Community Edition**.
- **Где скачать:** [jetbrains.com/pycharm/](https://www.jetbrains.com/pycharm/download/)

### 1.3. PostgreSQL
Проект использует базу данных PostgreSQL.
- **Где скачать:** [postgresql.org](https://www.postgresql.org/download/)
- **Инструмент:** Вместе с ним установится **pgAdmin 4** — это графический интерфейс для управления БД.

---

## 2. Настройка базы данных (PostgreSQL)

1. Откройте **pgAdmin 4**.
2. Введите пароль, который вы указали при установке PostgreSQL.
3. Нажмите правой кнопкой на **Databases** -> **Create** -> **Database...**
4. В поле "Database" введите название: `burnout_db`.
5. Нажмите **Save**.

---

## 3. Открытие проекта и создание виртуального окружения (venv)

1. Скачайте все файлы проекта в одну папку (например, `burnout_project`).
2. Запустите PyCharm.
3. Нажмите **Open** и выберите папку с проектом.
4. **Создание venv вручную (если PyCharm не предложил автоматически):**
   - Откройте **Terminal** в нижней части PyCharm.
   - Введите команду для создания окружения:
     ```bash
     python -m venv venv
     ```
   - **Активация окружения:**
     - *На Windows:* `venv\Scripts\activate`
     - *На macOS/Linux:* `source venv/bin/activate`
   - После активации в начале строки терминала появится надпись `(venv)`.
5. Также можно настроить через интерфейс: `Settings` -> `Project: burnout_project` -> `Python Interpreter` -> `Add Interpreter` -> `Virtualenv Environment`.

---

## 4. Установка зависимостей

Убедитесь, что ваш `venv` активирован (есть надпись `(venv)` в терминале), и введите:

```bash
pip install django django-bootstrap5 django-ckeditor psycopg2-binary dj-database-url
```

*Примечание: Если в корне проекта появится файл `requirements.txt`, можно просто ввести `pip install -r requirements.txt`.*

---

## 5. Настройка подключения к БД в Django

Откройте файл `burnout_app/settings.py`. Найдите секцию `DATABASES`. Измените её так, чтобы она указывала на вашу локальную БД:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'burnout_db',          # Название, которое вы дали в pgAdmin
        'USER': 'postgres',            # Ваш логин (обычно postgres)
        'PASSWORD': 'ваш_пароль',      # ВАШ ПАРОЛЬ от PostgreSQL
        'HOST': '127.0.0.1',
        'PORT': '5432',
    }
}
```

---

## 6. Применение миграций и создание данных

В терминале PyCharm выполните по очереди команды:

1. **Создание структуры таблиц:**
   ```bash
   python manage.py migrate
   ```

2. **Создание администратора (для входа в панель управления):**
   ```bash
   python manage.py createsuperuser
   ```
   *Введите логин, email (можно пропустить) и пароль.*

---

## 7. Запуск приложения

В терминале введите:
```bash
python manage.py runserver
```

Теперь откройте браузер и перейдите по адресу:
`http://127.0.0.1:8000/`

---

## Что в проекте лишнее (можно удалить для локального запуска)?

Эти папки и файлы нужны для работы в облаке Replit и не влияют на запуск в PyCharm:
- `client/` (исходники React-версии)
- `node_modules/`
- `package.json`, `package-lock.json`
- `vite.config.ts`, `tailwind.config.ts`
- `drizzle.config.ts`
- `.replit`, `replit.md`
- `start.sh`

---

## Основные функции приложения
1. **Для психолога:** Панель управления клиентами, назначение тестов, просмотр детальных результатов.
2. **Для клиента:** Личный кабинет со списком назначенных тестов, прохождение тестов онлайн, история результатов.
3. **Методики:** В систему уже встроены классические тесты (MBI, Бойко, CBI), данные для которых загружаются автоматически при первой миграции.
