# OpenAI API Compatibility Tester

Веб-приложение для тестирования совместимости вашего API с стандартом OpenAI API. Позволяет проверить все основные эндпоинты и функции, чтобы убедиться, что ваш сервис корректно реализует интерфейс OpenAI.

## 🚀 Возможности

- **Тест соединения** - проверка базовой доступности API
- **Список моделей** - получение доступных моделей через `/v1/models`
- **Chat Completions** - тестирование генерации ответов в формате чата
- **Text Completions** - тестирование legacy формата генерации текста
- **Embeddings** - проверка создания векторных представлений
- **Streaming Chat** - тестирование потоковой генерации ответов
- **Сводка результатов** - общая оценка совместимости

## 📦 Установка и запуск

### Вариант 1: Python HTTP сервер (рекомендуется)

```bash
# Перейдите в папку проекта
cd openai-compatible-test

# Запустите HTTP сервер
python3 -m http.server 8080

# Откройте в браузере
open http://localhost:8080
```

### Вариант 2: Node.js HTTP сервер

```bash
# Установите зависимости
npm install

# Запустите сервер
npm run serve

# Откройте в браузере
open http://localhost:8080
```

### Вариант 3: Прямое открытие

Можно просто открыть файл `index.html` в браузере, но для корректной работы CORS лучше использовать HTTP сервер.

## 🔧 Настройка

1. **API URL** - укажите базовый URL вашего API (например, `https://api.yourdomain.com/v1`)
2. **API Key** - введите ваш API ключ (если требуется авторизация)
3. **Модель** - укажите название модели для тестирования

## 🧪 Проведение тестов

### Базовые тесты

1. **Тест соединения** - нажмите кнопку "Запустить тест" в карточке "Тест соединения"
2. **Список моделей** - проверьте, возвращает ли ваш API список доступных моделей

### Тесты генерации

3. **Chat Completions** - введите сообщение и протестируйте генерацию ответа
4. **Text Completions** - введите промпт для тестирования legacy формата
5. **Streaming Chat** - проверьте потоковую генерацию ответов

### Дополнительные тесты

6. **Embeddings** - протестируйте создание векторных представлений текста

## 📊 Интерпретация результатов

### Статусы тестов

- ✅ **Пройден** - тест выполнен успешно
- ❌ **Ошибка** - обнаружена проблема совместимости
- ⏳ **Не запущен** - тест еще не выполнялся

### Оценка совместимости

- **80-100%** - Отличная совместимость
- **60-79%** - Хорошая совместимость
- **40-59%** - Частичная совместимость
- **0-39%** - Низкая совместимость

## 🔍 Ожидаемые форматы ответов

### /v1/models

```json
{
  "data": [
    {
      "id": "gpt-3.5-turbo",
      "object": "model",
      "created": 1677610602,
      "owned_by": "openai"
    }
  ]
}
```

### /v1/chat/completions

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "Ответ модели"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "total_tokens": 25
  }
}
```

### /v1/completions

```json
{
  "choices": [
    {
      "text": "Сгенерированный текст",
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "total_tokens": 20
  }
}
```

### /v1/embeddings

```json
{
  "data": [
    {
      "embedding": [0.1, 0.2, 0.3, ...],
      "index": 0
    }
  ],
  "usage": {
    "total_tokens": 8
  }
}
```

## 🔒 CORS и безопасность

Если вы тестируете API на другом домене, убедитесь что:

1. Ваш API поддерживает CORS заголовки:

   ```
   Access-Control-Allow-Origin: *
   Access-Control-Allow-Methods: GET, POST, OPTIONS
   Access-Control-Allow-Headers: Content-Type, Authorization
   ```

2. Для production использования рекомендуется настроить более строгие CORS правила

## 🛠️ Устранение проблем

### Частые ошибки

**CORS Error**

- Настройте CORS заголовки на вашем API сервере
- Или используйте прокси сервер для разработки

**401 Unauthorized**

- Проверьте правильность API ключа
- Убедитесь, что заголовок Authorization корректно передается

**404 Not Found**

- Проверьте правильность базового URL
- Убедитесь, что эндпоинты доступны по указанным путям

**500 Internal Server Error**

- Проверьте логи вашего API сервера
- Убедитесь, что запросы имеют правильный формат

### Отладка

1. Откройте Developer Tools (F12) в браузере
2. Перейдите на вкладку Network для просмотра HTTP запросов
3. Проверьте Console на наличие JavaScript ошибок

## 📝 Кастомизация

### Добавление новых тестов

Вы можете легко добавить новые тесты, модифицировав файл `app.js`:

```javascript
async function testCustomEndpoint() {
  showLoading("custom-result");

  try {
    const response = await makeApiRequest("/your-endpoint", {
      method: "POST",
      body: {
        /* ваши данные */
      },
    });

    // Обработка ответа
    const data = await response.json();
    testResults.custom = true;
    showResult("custom-result", "Тест пройден!");
  } catch (error) {
    testResults.custom = false;
    showResult("custom-result", error.message, true);
  }

  updateSummary();
}
```

### Изменение стилей

Модифицируйте файл `style.css` для изменения внешнего вида приложения.

## 🤝 Вклад в проект

Если вы нашли баг или хотите добавить новую функцию:

1. Создайте issue с описанием проблемы
2. Сделайте fork репозитория
3. Создайте feature branch
4. Отправьте pull request

## 📄 Лицензия

MIT License - используйте свободно для любых целей.

## 🔗 Полезные ссылки

- [OpenAI API Reference](https://platform.openai.com/docs/api-reference)
- [OpenAI API Specification](https://github.com/openai/openai-openapi)
- [CORS Guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
