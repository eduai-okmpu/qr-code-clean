# QR Code
Стартовый веб-интерфейс QR Code с входом и регистрацией через Firebase Authentication.

## Возможности
- регистрация по email и паролю;
- вход и выход;
- письмо подтверждения email;
- сброс пароля;
- экран личного кабинета;
- ссылка на поддержку: qrcode.support@gmail.com.

## Размещение сайта
Сайт публикуется через GitHub Pages: https://eduai-okmpu.github.io/qr-code-clean/

GitHub Pages настроен на публикацию из ветки `main`, корневой каталог `/`. Firebase Hosting для проекта отключён.

## Firebase Authentication
Проект Firebase: `qr-code-4e32c` (план Spark). Firebase используется для входа и регистрации. Веб API key находится в клиентской конфигурации и идентифицирует проект; это не административный секрет. Не добавляйте в репозиторий Firebase Admin credentials, service-account JSON или ключи других Google APIs.

Админ-панель отображается только для Firebase Authentication пользователя с custom claim `admin: true`. Такой claim нужно назначать через доверенный Firebase Admin SDK после регистрации аккаунта; он не задан автоматически. Перед добавлением пользовательских данных настройте Firestore Security Rules и App Check. Текущая версия ещё не сохраняет QR-коды в базе.
