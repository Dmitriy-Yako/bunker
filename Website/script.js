// --- ГЛОБАЛЬНОЕ СОСТОЯНИЕ ---
let currentUser = null;

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    // Принудительно скрываем контент приложения при старте
    document.getElementById('app-content').classList.add('hidden');
    document.getElementById('main-nav').classList.add('hidden');
    document.getElementById('auth-container').classList.remove('hidden');

    // Проверяем, какая вкладка авторизации активна (по умолчанию вход)
    switchAuthMode('login');

    // --- ДОБАВЛЕНИЕ ОБРАБОТКИ ENTER ---

    // Для формы ВХОДА
    const loginInputs = document.querySelectorAll('#form-login input');
    loginInputs.forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleLogin();
            }
        });
    });

    // Для формы РЕГИСТРАЦИИ
    const regInputs = document.querySelectorAll('#form-register input');
    regInputs.forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleRegister();
            }
        });
    });
});

// --- ЛОГИКА АВТОРИЗАЦИИ ---

function switchAuthMode(mode) {
    // Сброс активных классов
    document.getElementById('btn-tab-login').classList.remove('active');
    document.getElementById('btn-tab-register').classList.remove('active');
    document.getElementById('form-login').classList.remove('active');
    document.getElementById('form-register').classList.remove('active');

    // Очистка ошибок
    document.getElementById('login-error').textContent = '';
    document.getElementById('reg-error').textContent = '';

    if (mode === 'login') {
        document.getElementById('btn-tab-login').classList.add('active');
        document.getElementById('form-login').classList.add('active');
    } else {
        document.getElementById('btn-tab-register').classList.add('active');
        document.getElementById('form-register').classList.add('active');
    }
}

function handleRegister() {
    const nick = document.getElementById('reg-nick').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pass = document.getElementById('reg-pass').value.trim();
    const errorDiv = document.getElementById('reg-error');

    if (!nick || !email || !pass) {
        errorDiv.textContent = "Заполните все поля!";
        return;
    }

    // Проверка существования
    if (localStorage.getItem('user_' + nick)) {
        errorDiv.textContent = "Этот никнейм уже занят!";
        return;
    }

    // Создаем объект пользователя со статистикой
    const newUser = {
        nick: nick,
        email: email,
        password: pass,
        stats: {
            games: 0,
            wins: 0,
            losses: 0
        }
    };

    localStorage.setItem('user_' + nick, JSON.stringify(newUser));

    // Очищаем поля
    document.getElementById('reg-nick').value = '';
    document.getElementById('reg-email').value = '';
    document.getElementById('reg-pass').value = '';

    alert("Аккаунт успешно создан! Теперь войдите.");
    switchAuthMode('login');
}

function handleLogin() {
    const nick = document.getElementById('login-nick').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    const errorDiv = document.getElementById('login-error');

    if (!nick || !pass) {
        errorDiv.textContent = "Введите ник и пароль";
        return;
    }

    const storedUser = localStorage.getItem('user_' + nick);

    if (!storedUser) {
        errorDiv.textContent = "Пользователь не найден";
        return;
    }

    const userData = JSON.parse(storedUser);

    if (userData.password !== pass) {
        errorDiv.textContent = "Неверный пароль";
        return;
    }

    // УСПЕШНЫЙ ВХОД
    loginSuccess(userData);
}

// --- ЛОГИКА ИНТЕРФЕЙСА ПОСЛЕ ВХОДА ---

function loginSuccess(user) {
    currentUser = user;

    // --- ВАЖНОЕ ИЗМЕНЕНИЕ: Сохраняем никнейм текущего пользователя ---
    localStorage.setItem('current_user_nick', user.nick);
    // ---------------------------------------------------------------

    // 1. Переключаем видимость блоков
    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('main-nav').classList.remove('hidden');
    document.getElementById('app-content').classList.remove('hidden');

    // Добавляем класс body для смены выравнивания
    document.body.classList.add('app-active');

    // 2. Обновляем данные в интерфейсе
    updateProfileUI();

    // 3. Открываем вкладку Правил по умолчанию
    showTab('tab-rules');
}


function updateProfileUI() {
    if (!currentUser) return;

    // Навигация
    document.getElementById('nav-username').textContent = currentUser.nick;

    // Профиль
    document.getElementById('profile-nick').textContent = currentUser.nick;
    document.getElementById('profile-email').textContent = currentUser.email;

    // Статистика
    document.getElementById('stat-games').textContent = currentUser.stats.games;
    document.getElementById('stat-wins').textContent = currentUser.stats.wins;
    document.getElementById('stat-losses').textContent = currentUser.stats.losses;
}

// Переключение вкладок внутри приложения
function showTab(tabId) {
    // Убираем активный класс у всех кнопок навигации (кроме профиля, он особый)
    document.querySelectorAll('.nav-links .nav-btn').forEach(btn => btn.classList.remove('active'));

    // Подсветка кнопок (простая логика)
    if (tabId === 'tab-rules') document.querySelectorAll('.nav-links .nav-btn')[0].classList.add('active');
    if (tabId === 'tab-create') document.querySelectorAll('.nav-links .nav-btn')[1].classList.add('active');
    if (tabId === 'tab-join') document.querySelectorAll('.nav-links .nav-btn')[2].classList.add('active');
    if (tabId === 'tab-profile') document.querySelector('.profile-btn').classList.add('active');

    // Скрываем все табы контента
    document.querySelectorAll('.content-tab').forEach(tab => tab.classList.remove('active'));

    // Показываем нужный
    const target = document.getElementById(tabId);
    if (target) target.classList.add('active');
}

function logout() {
    // Сброс состояния
    currentUser = null;
    document.body.classList.remove('app-active');

    // Сброс полей ввода
    document.getElementById('login-nick').value = '';
    document.getElementById('login-pass').value = '';

    // Переключение экранов
    document.getElementById('app-content').classList.add('hidden');
    document.getElementById('main-nav').classList.add('hidden');
    document.getElementById('auth-container').classList.remove('hidden');

    switchAuthMode('login');
}

// Функция обновления цифры при движении ползунка
function updateSliderValue(val) {
    document.getElementById('slider-val').textContent = val;
}

// Функция создания комнаты
function createRoom() {
    const playerCount = document.getElementById('player-slider').value;
    const hostNick = localStorage.getItem('current_user_nick') || "Host"; // В файле script.js

    function createRoom() {
        const playerCount = document.getElementById('player-slider').value;
        // Отправляем запрос на сервер через сокет
        sendCreateRoom(playerCount);
    }

    function joinRoom() {
        const inputCode = document.getElementById('join-code-input').value.trim();
        const errorDiv = document.getElementById('join-error');

        if (!inputCode) {
            errorDiv.textContent = "Введите код";
            return;
        }

        // Отправляем запрос на сервер
        sendJoinRoom(inputCode);
    }

    // Генерируем код сразу здесь, чтобы знать, что сохранять
    const roomCode = generateRoomCodeForSetup();

    // 1. Создаем объект комнаты
    const newRoom = {
        code: roomCode,
        maxPlayers: parseInt(playerCount),
        players: [{ name: hostNick, isBot: false }], // Хост уже внутри
        createdAt: Date.now()
    };

    // 2. Сохраняем в "Базу данных" (localStorage)
    saveRoomToDatabase(newRoom);

    // 3. Записываем текущие настройки для себя
    localStorage.setItem('room_max_players', playerCount);
    localStorage.setItem('room_code', roomCode);
    localStorage.setItem('user_role', 'host'); // Помечаем, что мы хост

    // Переход на страницу лобби
    window.location.href = 'room.html';
}

// Вспомогательная функция генерации кода (дублируем логику из room.js или выносим в общее)
function generateRoomCodeForSetup() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Функция ПОДКЛЮЧЕНИЯ к комнате (НОВАЯ)
function joinRoom() {
    const inputCode = document.getElementById('join-code-input').value.trim().toUpperCase();
    const errorDiv = document.getElementById('join-error');
    const myNick = localStorage.getItem('current_user_nick');

    if (!inputCode) {
        errorDiv.textContent = "Введите код комнаты";
        return;
    }

    // Ищем комнату в базе
    const room = getRoomFromDatabase(inputCode);

    if (!room) {
        errorDiv.textContent = "Комната с таким кодом не найдена";
        return;
    }

    // Проверка: не заполнена ли комната
    if (room.players.length >= room.maxPlayers) {
        errorDiv.textContent = "Комната уже полна";
        return;
    }

    // Проверка: нет ли уже такого ника (простая защита)
    const isAlreadyIn = room.players.some(p => p.name === myNick);
    if (isAlreadyIn) {
        errorDiv.textContent = "Вы уже в этой комнате!";
        return;
    }

    // --- УСПЕШНОЕ ПОДКЛЮЧЕНИЕ ---

    // 1. Добавляем себя в список игроков в "базе"
    room.players.push({ name: myNick, isBot: false });
    updateRoomInDatabase(room);

    // 2. Настраиваем локальное хранилище для входа в лобби
    localStorage.setItem('room_code', room.code);
    localStorage.setItem('room_max_players', room.maxPlayers);
    localStorage.setItem('user_role', 'client'); // Мы не хост

    // 3. Переходим в лобби
    window.location.href = 'room.html';
}

// --- ФУНКЦИИ РАБОТЫ С "БАЗОЙ ДАННЫХ" (LocalStorage) ---

function saveRoomToDatabase(room) {
    let rooms = JSON.parse(localStorage.getItem('active_rooms') || '{}');
    rooms[room.code] = room;
    localStorage.setItem('active_rooms', JSON.stringify(rooms));
}

function getRoomFromDatabase(code) {
    let rooms = JSON.parse(localStorage.getItem('active_rooms') || '{}');
    return rooms[code];
}

function updateRoomInDatabase(room) {
    let rooms = JSON.parse(localStorage.getItem('active_rooms') || '{}');
    rooms[room.code] = room;
    localStorage.setItem('active_rooms', JSON.stringify(rooms));
}