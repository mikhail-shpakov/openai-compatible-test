// Глобальные переменные для отслеживания результатов тестов
let testResults = {
    connection: null,
    models: null,
    chatCompletion: null,
    completion: null,
    embedding: null,
    streaming: null
};

// Переменная для отслеживания выполнения всех тестов
let isRunningAllTests = false;

// Инициализация приложения
document.addEventListener('DOMContentLoaded', function() {
    // Переключение видимости API ключа
    document.getElementById('toggleKey').addEventListener('click', function() {
        const keyInput = document.getElementById('apiKey');
        const icon = this.querySelector('i');
        
        if (keyInput.type === 'password') {
            keyInput.type = 'text';
            icon.className = 'fas fa-eye-slash';
        } else {
            keyInput.type = 'password';
            icon.className = 'fas fa-eye';
        }
    });

    updateSummary();
});

// Утилитарные функции
function getApiConfig() {
    const url = document.getElementById('apiUrl').value.trim();
    const key = document.getElementById('apiKey').value.trim();
    const model = document.getElementById('model').value.trim();
    
    if (!url) {
        throw new Error('API URL не может быть пустым');
    }
    
    return { url, key, model };
}

function showResult(elementId, result, isError = false) {
    const element = document.getElementById(elementId);
    element.className = `result ${isError ? 'error' : 'success'}`;
    element.textContent = typeof result === 'string' ? result : JSON.stringify(result, null, 2);
}

function showLoading(elementId) {
    const element = document.getElementById(elementId);
    element.className = 'result loading';
    element.textContent = 'Выполняется запрос...';
}

function makeApiRequest(endpoint, options = {}) {
    const config = getApiConfig();
    const url = `${config.url.replace(/\/$/, '')}${endpoint}`;
    
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (config.key) {
        headers['Authorization'] = `Bearer ${config.key}`;
    }
    
    return fetch(url, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        ...options
    });
}

// Тест соединения
async function testConnection() {
    showLoading('connection-result');
    
    try {
        const config = getApiConfig();
        
        // Пробуем сделать базовый запрос к API
        const response = await makeApiRequest('/models');
        
        if (response.ok) {
            testResults.connection = true;
            showResult('connection-result', `✅ Соединение успешно установлено!\nStatus: ${response.status}\nURL: ${config.url}`);
        } else {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
    } catch (error) {
        testResults.connection = false;
        showResult('connection-result', `❌ Ошибка соединения:\n${error.message}`, true);
    }
    
    updateSummary();
}

// Тест списка моделей
async function testModels() {
    showLoading('models-result');
    
    try {
        const response = await makeApiRequest('/models');
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        
        if (data.data && Array.isArray(data.data)) {
            testResults.models = true;
            const modelsList = data.data.map(model => model.id || model.name || model).join('\n');
            showResult('models-result', `✅ Получено моделей: ${data.data.length}\n\nДоступные модели:\n${modelsList}`);
        } else {
            throw new Error('Неверный формат ответа: ожидается объект с полем data');
        }
    } catch (error) {
        testResults.models = false;
        showResult('models-result', `❌ Ошибка получения моделей:\n${error.message}`, true);
    }
    
    updateSummary();
}

// Тест Chat Completions
async function testChatCompletion() {
    showLoading('chat-result');
    
    try {
        const config = getApiConfig();
        const message = document.getElementById('chatMessage').value.trim();
        
        if (!message) {
            throw new Error('Сообщение не может быть пустым');
        }
        
        const requestBody = {
            model: config.model,
            messages: [
                {
                    role: "user",
                    content: message
                }
            ],
            max_tokens: 150,
            temperature: 0.7
        };
        
        const response = await makeApiRequest('/chat/completions', {
            method: 'POST',
            body: requestBody
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        
        if (data.choices && data.choices.length > 0) {
            testResults.chatCompletion = true;
            const reply = data.choices[0].message?.content || data.choices[0].text || 'Нет содержимого в ответе';
            showResult('chat-result', `✅ Ответ получен!\n\nВопрос: ${message}\n\nОтвет: ${reply}\n\nТокенов использовано: ${data.usage?.total_tokens || 'неизвестно'}`);
        } else {
            throw new Error('Неверный формат ответа: отсутствуют choices');
        }
    } catch (error) {
        testResults.chatCompletion = false;
        showResult('chat-result', `❌ Ошибка Chat Completion:\n${error.message}`, true);
    }
    
    updateSummary();
}

// Тест Text Completions (legacy)
async function testCompletion() {
    showLoading('completion-result');
    
    try {
        const config = getApiConfig();
        const prompt = document.getElementById('completionPrompt').value.trim();
        
        if (!prompt) {
            throw new Error('Промпт не может быть пустым');
        }
        
        const requestBody = {
            model: config.model,
            prompt: prompt,
            max_tokens: 150,
            temperature: 0.7
        };
        
        const response = await makeApiRequest('/completions', {
            method: 'POST',
            body: requestBody
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        
        if (data.choices && data.choices.length > 0) {
            testResults.completion = true;
            const completion = data.choices[0].text || 'Нет текста в ответе';
            showResult('completion-result', `✅ Completion получен!\n\nПромпт: ${prompt}\n\nОтвет: ${completion}\n\nТокенов использовано: ${data.usage?.total_tokens || 'неизвестно'}`);
        } else {
            throw new Error('Неверный формат ответа: отсутствуют choices');
        }
    } catch (error) {
        testResults.completion = false;
        showResult('completion-result', `❌ Ошибка Completion:\n${error.message}`, true);
    }
    
    updateSummary();
}

// Тест Embeddings
async function testEmbeddings() {
    showLoading('embedding-result');
    
    try {
        const config = getApiConfig();
        const text = document.getElementById('embeddingText').value.trim();
        
        if (!text) {
            throw new Error('Текст не может быть пустым');
        }
        
        // Автоматически выбираем правильную модель для embeddings
        let embeddingModel = 'text-embedding-ada-002'; // fallback
        
        if (config.model.includes('embedding')) {
            embeddingModel = config.model;
        } else if (config.model.includes('3-large')) {
            embeddingModel = 'text-embedding-3-large';
        } else if (config.model.includes('3-small')) {
            embeddingModel = 'text-embedding-3-small';
        }
        
        const requestBody = {
            model: embeddingModel,
            input: text
        };
        
        const response = await makeApiRequest('/embeddings', {
            method: 'POST',
            body: requestBody
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        
        if (data.data && data.data.length > 0 && data.data[0].embedding) {
            testResults.embedding = true;
            const embedding = data.data[0].embedding;
            const preview = embedding.slice(0, 5).map(x => x.toFixed(4)).join(', ');
            showResult('embedding-result', `✅ Embedding создан!\n\nМодель: ${embeddingModel}\nТекст: ${text}\n\nРазмерность: ${embedding.length}\nПревью: [${preview}...]\n\nТокенов использовано: ${data.usage?.total_tokens || 'неизвестно'}`);
        } else {
            throw new Error('Неверный формат ответа: отсутствует embedding');
        }
    } catch (error) {
        testResults.embedding = false;
        showResult('embedding-result', `❌ Ошибка Embedding:\n${error.message}`, true);
    }
    
    updateSummary();
}

// Тест Streaming Chat
async function testStreamingChat() {
    const resultElement = document.getElementById('stream-result');
    resultElement.className = 'result loading';
    resultElement.innerHTML = 'Подключаение к потоку...<div class="stream-content" id="stream-content"></div>';
    
    try {
        const config = getApiConfig();
        const message = document.getElementById('streamMessage').value.trim();
        
        if (!message) {
            throw new Error('Сообщение не может быть пустым');
        }
        
        const requestBody = {
            model: config.model,
            messages: [
                {
                    role: "user",
                    content: message
                }
            ],
            max_tokens: 200,
            temperature: 0.7,
            stream: true
        };
        
        const response = await makeApiRequest('/chat/completions', {
            method: 'POST',
            body: requestBody
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const streamContent = document.getElementById('stream-content');
        
        resultElement.className = 'result success';
        resultElement.innerHTML = `✅ Поток подключен! Получение ответа...<div class="stream-content" id="stream-content"></div>`;
        
        let fullResponse = '';
        let buffer = '';
        
        while (true) {
            const { value, done } = await reader.read();
            
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop(); // Сохраняем неполную строку
            
            for (const line of lines) {
                if (line.trim() === '') continue;
                if (line.trim() === 'data: [DONE]') continue;
                
                if (line.startsWith('data: ')) {
                    try {
                        const jsonData = JSON.parse(line.slice(6));
                        const delta = jsonData.choices?.[0]?.delta?.content;
                        
                        if (delta) {
                            fullResponse += delta;
                            const tokenSpan = document.createElement('span');
                            tokenSpan.className = 'stream-token';
                            tokenSpan.textContent = delta;
                            streamContent.appendChild(tokenSpan);
                            streamContent.scrollTop = streamContent.scrollHeight;
                        }
                    } catch (e) {
                        console.warn('Ошибка парсинга SSE:', e);
                    }
                }
            }
        }
        
        testResults.streaming = true;
        resultElement.innerHTML = `✅ Потоковый ответ получен!\n\nВопрос: ${message}\n\nПолный ответ:\n${fullResponse}\n\nДлина: ${fullResponse.length} символов<div class="stream-content">${streamContent.innerHTML}</div>`;
        
    } catch (error) {
        testResults.streaming = false;
        showResult('stream-result', `❌ Ошибка Streaming:\n${error.message}`, true);
    }
    
    updateSummary();
}

// Обновление сводки результатов
function updateSummary() {
    const summaryElement = document.getElementById('summary');
    
    const tests = [
        { name: 'Соединение', result: testResults.connection },
        { name: 'Список моделей', result: testResults.models },
        { name: 'Chat Completions', result: testResults.chatCompletion },
        { name: 'Text Completions', result: testResults.completion },
        { name: 'Embeddings', result: testResults.embedding },
        { name: 'Streaming Chat', result: testResults.streaming }
    ];
    
    const passedTests = tests.filter(test => test.result === true).length;
    const failedTests = tests.filter(test => test.result === false).length;
    const totalTests = tests.filter(test => test.result !== null).length;
    
    let html = '';
    
    if (totalTests === 0) {
        html = '<p style="text-align: center; color: #718096; font-style: italic;">Запустите тесты для просмотра результатов</p>';
    } else {
        html = `<div style="margin-bottom: 1rem; text-align: center;">
            <strong>Результаты тестирования: ${passedTests}/${totalTests} тестов пройдено</strong>
        </div>`;
        
        tests.forEach(test => {
            let statusClass = 'pending';
            let statusText = 'Не запущен';
            
            if (test.result === true) {
                statusClass = 'success';
                statusText = 'Пройден';
            } else if (test.result === false) {
                statusClass = 'error';
                statusText = 'Ошибка';
            }
            
            html += `
                <div class="status-item">
                    <span>${test.name}</span>
                    <span class="status ${statusClass}">${statusText}</span>
                </div>
            `;
        });
        
        // Общая оценка совместимости
        if (totalTests > 0) {
            const compatibility = Math.round((passedTests / totalTests) * 100);
            let compatibilityText = '';
            let compatibilityColor = '';
            
            if (compatibility >= 80) {
                compatibilityText = 'Отличная совместимость';
                compatibilityColor = '#22543d';
            } else if (compatibility >= 60) {
                compatibilityText = 'Хорошая совместимость';
                compatibilityColor = '#744210';
            } else if (compatibility >= 40) {
                compatibilityText = 'Частичная совместимость';
                compatibilityColor = '#c05621';
            } else {
                compatibilityText = 'Низкая совместимость';
                compatibilityColor = '#742a2a';
            }
            
            html += `
                <div style="margin-top: 1rem; padding: 1rem; background: #f7fafc; border-radius: 10px; text-align: center;">
                    <div style="font-size: 1.2rem; font-weight: 600; color: ${compatibilityColor};">
                        ${compatibilityText} (${compatibility}%)
                    </div>
                    <div style="color: #718096; font-size: 0.9rem; margin-top: 0.5rem;">
                        На основе ${totalTests} выполненных тестов
                    </div>
                </div>
            `;
        }
    }
    
    summaryElement.innerHTML = html;
}

// Запуск всех тестов автоматически
async function runAllTests() {
    if (isRunningAllTests) return;
    
    isRunningAllTests = true;
    const runAllBtn = document.getElementById('runAllBtn');
    const progressElement = document.getElementById('run-all-progress');
    
    // Блокируем кнопку и показываем прогресс
    runAllBtn.disabled = true;
    runAllBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Выполняется...';
    
    // Сбрасываем все результаты
    testResults = {
        connection: null,
        models: null,
        chatCompletion: null,
        completion: null,
        embedding: null,
        streaming: null
    };
    updateSummary();
    
    try {
        // Шаг 1: Тест соединения
        updateRunAllProgress('🔗 Проверка соединения...', progressElement);
        await delay(500);
        await testConnection();
        
        if (!testResults.connection) {
            throw new Error('Не удалось установить соединение с API');
        }
        
        // Шаг 2: Получение списка моделей и установка первой
        updateRunAllProgress('📋 Получение списка моделей...', progressElement);
        await delay(500);
        const firstModel = await getAndSetFirstModel();
        
        if (!testResults.models) {
            throw new Error('Не удалось получить список моделей');
        }
        
        updateRunAllProgress(`🎯 Установлена модель: ${firstModel}`, progressElement);
        await delay(1000);
        
        // Шаг 3: Chat Completions
        updateRunAllProgress('💬 Тестирование Chat Completions...', progressElement);
        await delay(500);
        await testChatCompletion();
        
        // Шаг 4: Text Completions
        updateRunAllProgress('📝 Тестирование Text Completions...', progressElement);
        await delay(500);
        await testCompletion();
        
        // Шаг 5: Embeddings
        updateRunAllProgress('🔢 Тестирование Embeddings...', progressElement);
        await delay(500);
        await testEmbeddings();
        
        // Шаг 6: Streaming Chat
        updateRunAllProgress('🌊 Тестирование Streaming Chat...', progressElement);
        await delay(500);
        await testStreamingChat();
        
        // Завершение
        const passedTests = Object.values(testResults).filter(result => result === true).length;
        const totalTests = Object.values(testResults).filter(result => result !== null).length;
        const successRate = Math.round((passedTests / totalTests) * 100);
        
        updateRunAllProgress(`✅ Все тесты завершены! Успешно: ${passedTests}/${totalTests} (${successRate}%)`, progressElement, 'completed');
        
    } catch (error) {
        updateRunAllProgress(`❌ Ошибка при выполнении тестов: ${error.message}`, progressElement, 'error');
    } finally {
        // Разблокируем кнопку
        isRunningAllTests = false;
        runAllBtn.disabled = false;
        runAllBtn.innerHTML = '<i class="fas fa-rocket"></i> Запустить все тесты автоматически';
        
        // Через 5 секунд очищаем прогресс
        setTimeout(() => {
            if (!isRunningAllTests) {
                progressElement.textContent = '';
                progressElement.className = 'run-all-progress';
            }
        }, 5000);
    }
}

// Получение списка моделей и установка первой
async function getAndSetFirstModel() {
    try {
        const response = await makeApiRequest('/models');
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        
        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
            // Получаем первую модель из списка
            const firstModel = data.data[0].id || data.data[0].name || data.data[0];
            
            // Устанавливаем её в поле ввода
            document.getElementById('model').value = firstModel;
            
            // Записываем результат как успешный
            testResults.models = true;
            const modelsList = data.data.map(model => model.id || model.name || model).join('\n');
            showResult('models-result', `✅ Получено моделей: ${data.data.length}\n\nУстановлена модель: ${firstModel}\n\nДоступные модели:\n${modelsList}`);
            
            return firstModel;
        } else {
            throw new Error('Список моделей пуст или имеет неверный формат');
        }
    } catch (error) {
        testResults.models = false;
        showResult('models-result', `❌ Ошибка получения моделей:\n${error.message}`, true);
        throw error;
    }
}

// Обновление прогресса выполнения всех тестов
function updateRunAllProgress(message, element, className = 'running') {
    element.textContent = message;
    element.className = `run-all-progress ${className}`;
}

// Вспомогательная функция задержки
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}