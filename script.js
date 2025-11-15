document.addEventListener('DOMContentLoaded', () => {
    const SQUARE_SIZE = 10;
    // Посилання на DOM елементи
    const playButton = document.getElementById('playButton');
    const block3 = document.querySelector('.block3');
    const resultsContainer = document.getElementById('resultsContainer');
    const tankInfo = document.getElementById('tankInfo');
    let originalBlock3Content = block3.innerHTML;

    
    let workArea, animArea, controlsArea, messageArea, closeButton, startButton, reloadButton;
    let square1, square2;

    // --- Стан гри ---
    let animationFrameId;
    let gameRunning = false;
    let eventCounter = 0;
    let eventsBatch = []; // Для LocalStorage
    const directions = ['left', 'up', 'right', 'down']; 
    const squares = [
        { id: 1, element: null, x: 0, y: 0, step: 1, dirIndex: 0, color: 'red' }, //
        { id: 2, element: null, x: 0, y: 0, step: 1, dirIndex: 0, color: 'green' } //
    ];

    playButton.addEventListener('click', showWorkArea);

    function showWorkArea() {
        eventsBatch = [];
        eventCounter = 0; 
        localStorage.removeItem('eventsBatch'); // Очистити LocalStorage

        if (tankInfo) tankInfo.style.display = 'block'; // Показуємо танки
        if (resultsContainer) resultsContainer.innerHTML = ''; // Очищуємо стару таблицю

        logEvent('Натиснуто Play. Створення робочої зони.'); // Тепер це [1]
        
        //Ховаємо оригінальний зміст та створюємо ігрову зону
        originalBlock3Content = block3.innerHTML;
        block3.innerHTML = '';

        workArea = document.createElement('div');
        workArea.id = 'workArea';

        controlsArea = document.createElement('div');
        controlsArea.id = 'controlsArea';

        messageArea = document.createElement('div');
        messageArea.id = 'messageArea';
        messageArea.textContent = 'Готовий до старту...';

        const buttonGroup = document.createElement('div');
        
        startButton = document.createElement('button');
        startButton.id = 'startButton';
        startButton.textContent = 'Start';
        startButton.addEventListener('click', startGame);

        reloadButton = document.createElement('button');
        reloadButton.id = 'reloadButton';
        reloadButton.textContent = 'Reload';
        reloadButton.style.display = 'none';
        reloadButton.addEventListener('click', reloadGame);

        closeButton = document.createElement('button');
        closeButton.id = 'closeButton';
        closeButton.textContent = 'Close';
        closeButton.addEventListener('click', closeWorkArea);

        buttonGroup.append(startButton, reloadButton, closeButton);
        controlsArea.append(messageArea, buttonGroup);

        animArea = document.createElement('div');
        animArea.id = 'animArea';

        squares.forEach(sq => {
            sq.element = document.createElement('div');
            sq.element.className = `square ${sq.color}`;
            animArea.appendChild(sq.element);
        });

        workArea.append(controlsArea, animArea);
        block3.appendChild(workArea);

        //Розмістити квадрати
        resetSquaresPosition();
    }
    // Закрити ігрову зону і показати результати
    function closeWorkArea() {

        logEvent('Натиснуто Close.');
        stopAnimation('close');

        //Відправити накопичені дані на сервер
        if (eventsBatch.length > 0) {
            sendBatchEvents(eventsBatch);
        }

        //Отримати всі дані з сервера і показати
        fetchAndDisplayResults();

        //Відновити оригінальний вміст block3
        block3.innerHTML = originalBlock3Content;

        // Повторно прив'язати слухача до кнопки Play
        const newPlayButton = document.getElementById('playButton');
        if (newPlayButton) {
            newPlayButton.addEventListener('click', showWorkArea);
        } else {
            document.getElementById('playButton').addEventListener('click', showWorkArea);
        }
    }

    // === ЛОГІКА ГРИ ===
    // Запуск анімації
    function startGame() {
        logEvent('Натиснуто Start.');
        startButton.disabled = true;
        gameRunning = true;
        animationFrameId = requestAnimationFrame(gameLoop);
    }

    function stopAnimation(reason = 'collision') {
        if (!gameRunning) return;
        gameRunning = false;
        cancelAnimationFrame(animationFrameId);
        
        //Якщо reason - collision, залогувати та показати кнопку Reload
        if(reason === 'collision') {
            logEvent('Зіткнення! Анімацію зупинено.');
            startButton.style.display = 'none';
            startButton.disabled = false;
            reloadButton.style.display = 'inline-block';
        }
        // якщо reason - close, нічого не робимо
    }

    // Перезапуск гри
    function reloadGame() {
        // Скидаємо лічильник подій і очищаємо накопичені події
        eventCounter = 0;
        eventsBatch = [];
        localStorage.removeItem('eventsBatch');

        logEvent('Натиснуто Reload.');
        
        resetSquaresPosition();
        
        reloadButton.style.display = 'none';
        startButton.style.display = 'inline-block'; //
        startButton.disabled = false;
    }

    function resetSquaresPosition() {
        const animRect = animArea.getBoundingClientRect();
        
        squares.forEach(sq => {
            // -10, щоб квадрат не з'явився за межами
            sq.x = Math.random() * (animRect.width - SQUARE_SIZE); //
            sq.y = Math.random() * (animRect.height - SQUARE_SIZE); //
            sq.step = 1; // Скинути крок
            sq.dirIndex = 0; // Скинути напрямок
            sq.element.style.transform = `translate(${sq.x}px, ${sq.y}px)`;
        });
        logEvent('Квадрати на нових позиціях.'); //
    }

    // Основний цикл гри
    function gameLoop() {
        if (!gameRunning) return;

        //Для кожного квадрата рух і перевірка зіткнень
        squares.forEach(sq => {
            moveSquare(sq);
            checkWallCollision(sq);
        });

        checkSquareCollision();

        logEvent('Крок анімації.', 'step'); //

        animationFrameId = requestAnimationFrame(gameLoop);
    }

    // Рух квадрата
    function moveSquare(sq) {
        const direction = directions[sq.dirIndex];
        //
        switch (direction) {
            case 'left': sq.x -= sq.step; break;
            case 'up': sq.y -= sq.step; break;
            case 'right': sq.x += sq.step; break;
            case 'down': sq.y += sq.step; break;
        }
        sq.element.style.transform = `translate(${sq.x}px, ${sq.y}px)`;
    }

    // Перевірка зіткнення зі стінами
    function checkWallCollision(sq) {  
        // Потрібні відносні координати в animArea
        const boundaries = {
            top: 0,
            left: 0,
            bottom: animArea.clientHeight - SQUARE_SIZE,
            right: animArea.clientWidth - SQUARE_SIZE
        };

        let hitWall = false;

        //Умови зіткнення
        if (sq.x < boundaries.left) {
            sq.x = boundaries.left;
            hitWall = true;
        } else if (sq.x > boundaries.right) {
            sq.x = boundaries.right;
            hitWall = true;
        }

        if (sq.y < boundaries.top) {
            sq.y = boundaries.top;
            hitWall = true;
        } else if (sq.y > boundaries.bottom) {
            sq.y = boundaries.bottom;
            hitWall = true;
        }

        if (hitWall) {
            logEvent(`Квадрат ${sq.color} торкнувся стіни.`); 
            sq.dirIndex = (sq.dirIndex + 1) % 4; // Зміна напрямку
            sq.step += 1; // Збільшення кроку
        }
    }

    // Перевірка зіткнення між квадратами
    function checkSquareCollision() {
        const sq1 = squares[0];
        const sq2 = squares[1];

        // Проста AABB перевірка зіткнення
        const rect1 = { x: sq1.x, y: sq1.y, w: SQUARE_SIZE, h: SQUARE_SIZE };
        const rect2 = { x: sq2.x, y: sq2.y, w: SQUARE_SIZE, h: SQUARE_SIZE };

        //Ліва сторона rect1 знаходиться лівіше, ніж права сторона rect2
        //Права сторона rect1 знаходиться правіше, ніж ліва сторона rect2
        //Верхня сторона rect1 знаходиться вище, ніж нижня сторона rect2
        //Нижня сторона rect1 знаходиться нижче, ніж верхня сторона rect2
        if (rect1.x < rect2.x + rect2.w &&
            rect1.x + rect1.w > rect2.x &&
            rect1.y < rect2.y + rect2.h &&
            rect1.h + rect1.y > rect2.y) {
            // Зіткнення!
            stopAnimation('collision');
        }
    }

    //===ЗБЕРЕЖЕННЯ ПОДІЙ ===
    let lastStepLogTime = 0;
    // Функція логування подій
    function logEvent(message, type = 'user') {
        // Обмеження логування кроків, щоб уникнути перевантаження
        if (type === 'step') {
            const now = performance.now();
            if (now - lastStepLogTime < 250) { // Логувати крок не частіше 4 разів на секунду
                return;
            }
            lastStepLogTime = now;
        }
        
        eventCounter++;
        const timestamp = new Date().toISOString();
        const eventData = {
            id: eventCounter,
            time: timestamp,
            message: message
        };

        //Негайне відправлення на сервер
        sendImmediateEvent(eventData);

        // 2. Акумуляція в LocalStorage
        eventsBatch.push(eventData);
        try {
            localStorage.setItem('eventsBatch', JSON.stringify(eventsBatch)); //
        } catch (e) {
            console.error('Помилка збереження в LocalStorage:', e);
        }

        // 3. Відображення повідомлення в 'controls'
        if (messageArea) {
            messageArea.textContent = `[${eventCounter}] ${message}`;
        }
    }

    //асинхронні функції відправлення даних на сервер
    async function sendImmediateEvent(eventData) {
        try {
            //використання fetch для відправки даних на сервер
            await fetch('save_event.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(eventData)
            });
        } catch (error) {
            console.error('Помилка негайного відправлення:', error);
        }
    }

    async function sendBatchEvents(batchData) {
        try {
            //використання fetch для відправки даних на сервер
            await fetch('save_batch.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(batchData)
            });
            localStorage.removeItem('eventsBatch'); // Очистити після успішної відправки
        } catch (error) {
            console.error('Помилка пакетного відправлення:', error);
        }
    }

    // === ЛОГІКА ВІДОБРАЖЕННЯ РЕЗУЛЬТАТІВ ===

    async function fetchAndDisplayResults() {
        try {
            // Отримуємо дані з сервера
            const response = await fetch('get_events.php');
            const data = await response.json();
            if (tankInfo) tankInfo.style.display = 'none';

            // Формуємо HTML для відображення отриманих даних
            resultsContainer.innerHTML = `
                <h3 style="color: white;">Збережені Події</h3>
                <table id="resultsTable">
                    <thead>
                        <tr>
                            <th>Негайне Збереження (Сервер)</th>
                            <th>Акумульоване Збереження (LocalStorage -> Сервер)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${formatResults(data.immediate, data.batch)}
                    </tbody>
                </table>
            `;
        } catch (error) {
            console.error('Помилка отримання результатів:', error);
            resultsContainer.innerHTML = '<p style="color: red;">Не вдалося завантажити результати.</p>';
        }
    }
    //Допоміжна функція форматування результатів у таблицю
    function formatResults(immediate, batch) {
        const maxRows = Math.max(immediate.length, batch.length);
        let rows = '';

        for (let i = 0; i < maxRows; i++) {
            const immEvent = immediate[i] ? `[${immediate[i].id}] ${immediate[i].time_server} - ${immediate[i].message}` : '';
            const batchEvent = batch[i] ? `[${batch[i].id}] ${batch[i].time_local} - ${batch[i].message}` : '';
            
            rows += `
                <tr>
                    <td>${immEvent}</td>
                    <td>${batchEvent}</td>
                </tr>
            `;
        }
        return rows;
    }

});