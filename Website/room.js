let roomConfig = {
    code: '',
    maxPlayers: 4,
    players: []
};

document.addEventListener('DOMContentLoaded', () => {
    initLobby();
});

function initLobby() {
    const myNick = localStorage.getItem('current_user_nick') || "Игрок";
    const savedCode = localStorage.getItem('room_code');
    const userRole = localStorage.getItem('user_role'); // 'host' или 'client'

    if (!savedCode) {
        alert("Ошибка: Код комнаты не найден. Вернитесь в меню.");
        window.location.href = 'register.html';
        return;
    }

    roomConfig.code = savedCode;

    // --- ЛОГИКА ЗАГРУЗКИ ---

    if (userRole === 'host') {
        // Если мы ХОСТ: берем настройки из localStorage (которые сохранили при создании)
        const savedMax = localStorage.getItem('room_max_players');
        roomConfig.maxPlayers = savedMax ? parseInt(savedMax) : 4;

        // Инициализируем игроков (Хост + пустота, боты добавляются вручную в лобби)
        // Примечание: В реальном проекте хост тоже должен синхронизироваться с базой, 
        // но для простоты оставим локальное управление ботами для хоста.
        roomConfig.players = [{ name: myNick, isBot: false }];

        // Обновляем базу, чтобы клиенты видели хоста
        syncCurrentRoomToDb();

    } else {
        // Если мы КЛИЕНТ (присоединившийся):
        // Загружаем ВСЕ данные из базы данных
        const roomData = getRoomFromDatabase(roomConfig.code);

        if (roomData) {
            roomConfig.maxPlayers = roomData.maxPlayers;
            roomConfig.players = roomData.players;
        } else {
            alert("Комната была удалена или не найдена.");
            window.location.href = 'register.html';
            return;
        }
    }

    // Отрисовка интерфейса
    document.getElementById('room-code-display').textContent = roomConfig.code;
    renderSlots();
    updateStatus();
}

// Вспомогательная функция синхронизации текущего состояния с базой
function syncCurrentRoomToDb() {
    const rooms = JSON.parse(localStorage.getItem('active_rooms') || '{}');
    if (rooms[roomConfig.code]) {
        // Сохраняем текущий список игроков (включая добавленных ботов) в базу
        rooms[roomConfig.code].players = roomConfig.players;
        localStorage.setItem('active_rooms', JSON.stringify(rooms));
    }
}


function generateRoomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Отрисовка слотов (ОБНОВЛЕНО)
function renderSlots() {
    const grid = document.getElementById('players-grid');
    grid.innerHTML = '';

    // Рисуем занятые слоты
    roomConfig.players.forEach((player, index) => {
        const slot = document.createElement('div');
        // Добавляем класс is-bot, если это бот
        slot.className = `player-slot filled ${player.isBot ? 'is-bot' : ''}`;

        // Кнопка удаления (крестик)
        const removeBtn = player.isBot ?
            `<button class="remove-bot-btn" onclick="removeBotByIndex(${index})">✖</button>` :
            '';

        slot.innerHTML = `
            ${removeBtn}
            <div class="slot-avatar">👤</div>
            <div class="slot-name">${player.name}</div>
            <div class="slot-status">Готов</div>
        `;
        grid.appendChild(slot);
    });

    // Рисуем пустые слоты
    const emptySlotsCount = roomConfig.maxPlayers - roomConfig.players.length;

    for (let i = 0; i < emptySlotsCount; i++) {
        const slot = document.createElement('div');
        slot.className = 'player-slot';
        slot.innerHTML = `
            <div class="slot-avatar" style="color: #444;">+</div>
            <div class="slot-status">Ожидание...</div>
        `;
        grid.appendChild(slot);
    }
}

function updateStatus() {
    const current = roomConfig.players.length;
    const max = roomConfig.maxPlayers;

    document.getElementById('current-players').textContent = current;
    document.getElementById('max-players').textContent = max;

    const percentage = (current / max) * 100;
    document.getElementById('progress-bar-fill').style.width = percentage + '%';

    const startBtn = document.getElementById('start-btn');
    const errorDiv = document.getElementById('start-error');

    if (errorDiv) errorDiv.textContent = "";
    startBtn.disabled = false;
    startBtn.textContent = "НАЧАТЬ ИГРУ";
}

function copyCode() {
    const code = document.getElementById('room-code-display').textContent;
    navigator.clipboard.writeText(code).then(() => {
        alert("Код скопирован: " + code);
    });
}

// --- ФУНКЦИИ УПРАВЛЕНИЯ БОТАМИ ---

// 1. Добавить бота
function simulateJoin() {
    if (roomConfig.players.length >= roomConfig.maxPlayers) {
        return;
    }

    const botNames = ["Выживший", "Сталкер", "Доктор", "Инженер", "Повар", "Мародер"];
    const randomName = botNames[Math.floor(Math.random() * botNames.length)] + " " + Math.floor(Math.random() * 100);

    roomConfig.players.push({ name: randomName, isBot: true });

    renderSlots();
    updateStatus();
    syncCurrentRoomToDb();
}

// 2. Удалить ПОСЛЕДНЕГО бота (кнопка внизу)
function removeLastBot() {
    // Ищем последнего игрока, который является ботом
    // Идем с конца массива
    for (let i = roomConfig.players.length - 1; i >= 0; i--) {
        if (roomConfig.players[i].isBot) {
            roomConfig.players.splice(i, 1); // Удаляем из массива
            renderSlots();
            updateStatus();
            syncCurrentRoomToDb();
            return; // Выходим после удаления одного
        }
    }
    // Если ботов нет
    const errorDiv = document.getElementById('start-error');
    errorDiv.textContent = "В комнате нет ботов для удаления.";
    setTimeout(() => errorDiv.textContent = "", 2000);
}

// 3. Удалить конкретного бота по индексу (крестик на карточке)
function removeBotByIndex(index) {
    // Дополнительная проверка безопасности
    if (roomConfig.players[index] && roomConfig.players[index].isBot) {
        roomConfig.players.splice(index, 1);
        renderSlots();
        updateStatus();
        syncCurrentRoomToDb();
    }
}

// Попытка начать игру
function tryStartGame() {
    const current = roomConfig.players.length;
    const max = roomConfig.maxPlayers;
    const errorDiv = document.getElementById('start-error');

    if (current < max) {
        errorDiv.textContent = `Не хватает игроков! Зашло ${current} из ${max}.`;

        const btn = document.getElementById('start-btn');
        btn.style.transform = "translateX(5px)";
        setTimeout(() => btn.style.transform = "translateX(0)", 100);
        setTimeout(() => btn.style.transform = "translateX(-5px)", 200);
        setTimeout(() => btn.style.transform = "translateX(0)", 300);

    } else {
        errorDiv.textContent = "";
        alert("Все игроки в сборе! Переход к игре...");
        // window.location.href = 'game.html';
    }
}