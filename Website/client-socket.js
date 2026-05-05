// Адрес твоего сервера (если запускаешь локально)
const SERVER_URL = "http://localhost:3000";
let socket;

// Запускается при загрузке любой страницы
document.addEventListener('DOMContentLoaded', () => {
    const nick = localStorage.getItem('current_user_nick');
    if (nick) {
        connectToServer(nick);
    }
});

function connectToServer(nickname) {
    socket = io(SERVER_URL);

    socket.on('connect', () => {
        console.log("Подключено к серверу!");
    });

    // Если сервер вернул ошибку
    socket.on('errorMsg', (msg) => {
        alert(msg);
    });

    // Если комната успешно создана
    socket.on('roomCreated', (data) => {
        // Сохраняем код и переходим в лобби
        localStorage.setItem('room_code', data.code);
        window.location.href = `room.html?code=${data.code}`;
    });

    // Если обновились игроки (кто-то вошел/вышел)
    socket.on('updatePlayers', (data) => {
        updateLobbyUI(data.players, data.maxPlayers);
    });

    socket.on('gameStarted', () => {
        alert("Игра началась!");
        // Тут потом будет переход на экран игры
    });
}

// Функция, которую мы вызываем из script.js при создании комнаты
function sendCreateRoom(maxPlayers) {
    const nick = localStorage.getItem('current_user_nick');
    if (socket && nick) {
        socket.emit('createRoom', { nickname: nick, maxPlayers: maxPlayers });
    }
}

// Функция, которую мы вызываем при входе по коду
function sendJoinRoom(code) {
    const nick = localStorage.getItem('current_user_nick');
    if (socket && nick) {
        socket.emit('joinRoom', { code: code, nickname: nick });
    }
}

// Функция отрисовки лобби (берет данные с сервера)
function updateLobbyUI(players, maxPlayers) {
    const grid = document.getElementById('players-grid');
    if (!grid) return; // Если мы не в лобби, выходим

    grid.innerHTML = '';

    // Рисуем игроков
    players.forEach(p => {
        const div = document.createElement('div');
        div.className = 'player-slot filled';
        // Подсветка себя зеленым
        if (p.nickname === localStorage.getItem('current_user_nick')) {
            div.style.borderColor = '#4cd137';
        }

        div.innerHTML = `
            <div class="slot-avatar">👤</div>
            <div class="slot-name">${p.nickname}</div>
            <div class="slot-status">${p.isHost ? 'HOST' : 'Игрок'}</div>
        `;
        grid.appendChild(div);
    });

    // Рисуем пустые места
    const empty = maxPlayers - players.length;
    for (let i = 0; i < empty; i++) {
        const div = document.createElement('div');
        div.className = 'player-slot';
        div.innerHTML = `<div class="slot-status">Ожидание...</div>`;
        grid.appendChild(div);
    }

    // Обновляем цифры
    document.getElementById('current-players').textContent = players.length;
    document.getElementById('max-players').textContent = maxPlayers;

    // Кнопка старта
    const myNick = localStorage.getItem('current_user_nick');
    const amIHost = players.find(p => p.nickname === myNick).isHost;
    const startBtn = document.getElementById('start-btn');

    if (startBtn) {
        if (amIHost && players.length === maxPlayers) {
            startBtn.disabled = false;
            startBtn.textContent = "НАЧАТЬ ИГРУ";
            startBtn.onclick = () => {
                const urlParams = new URLSearchParams(window.location.search);
                socket.emit('startGameRequest', urlParams.get('code'));
            };
        } else if (amIHost) {
            startBtn.disabled = true;
            startBtn.textContent = `Ждем игроков (${players.length}/${maxPlayers})`;
        } else {
            startBtn.disabled = true;
            startBtn.textContent = "Ждем хоста...";
        }
    }
}