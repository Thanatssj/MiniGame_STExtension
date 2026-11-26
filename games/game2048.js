const SIZE = 4;
const TARGET = 2048;
const BEST_SCORE_KEY = 'miniGameExtension.2048.bestScore';

function readBestScore() {
    try {
        return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0;
    } catch {
        return 0;
    }
}

function saveBestScore(value) {
    try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch {
        // The game still works when browser storage is unavailable.
    }
}

function createEmptyBoard() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function slideLine(line) {
    const values = line.filter(value => value !== 0);
    const result = [];
    let gained = 0;

    for (let index = 0; index < values.length; index += 1) {
        if (values[index] === values[index + 1]) {
            const mergedValue = values[index] * 2;
            result.push(mergedValue);
            gained += mergedValue;
            index += 1;
        } else {
            result.push(values[index]);
        }
    }

    while (result.length < SIZE) {
        result.push(0);
    }

    return { line: result, gained };
}

export function mount2048(container) {
    if (!container) {
        return () => {};
    }

    container.innerHTML = `
        <div class="mg2048">
            <div class="mg2048-heading">
                <div>
                    <p class="mg2048-eyebrow">NUMBER PUZZLE</p>
                    <h2>2048</h2>
                </div>
                <button class="mg2048-new-button" type="button" data-action="new">New game</button>
            </div>

            <div class="mg2048-score-row">
                <div class="mg2048-score-box">
                    <span>SCORE</span>
                    <strong id="mg2048-score">0</strong>
                </div>
                <div class="mg2048-score-box">
                    <span>BEST</span>
                    <strong id="mg2048-best">0</strong>
                </div>
            </div>

            <div class="mg2048-board-wrap">
                <div class="mg2048-board" id="mg2048-board" role="grid" aria-label="2048 game board"></div>
                <div class="mg2048-overlay" id="mg2048-overlay" hidden>
                    <div class="mg2048-overlay-card">
                        <strong id="mg2048-overlay-title">2048!</strong>
                        <p id="mg2048-overlay-message">ยอดเยี่ยมเลย!</p>
                        <div class="mg2048-overlay-actions">
                            <button type="button" data-action="continue" id="mg2048-continue">เล่นต่อ</button>
                            <button type="button" data-action="new">เริ่มใหม่</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="mg2048-controls" aria-label="Move controls">
                <span></span>
                <button type="button" data-move="up" aria-label="Move up">↑</button>
                <span></span>
                <button type="button" data-move="left" aria-label="Move left">←</button>
                <button type="button" data-move="down" aria-label="Move down">↓</button>
                <button type="button" data-move="right" aria-label="Move right">→</button>
            </div>

            <p class="mg2048-help">ปัดบนกระดานเพื่อเลื่อนตัวเลข หรือใช้ปุ่มลูกศร / WASD</p>
        </div>
    `;

    const boardElement = container.querySelector('#mg2048-board');
    const scoreElement = container.querySelector('#mg2048-score');
    const bestElement = container.querySelector('#mg2048-best');
    const overlayElement = container.querySelector('#mg2048-overlay');
    const overlayTitle = container.querySelector('#mg2048-overlay-title');
    const overlayMessage = container.querySelector('#mg2048-overlay-message');
    const continueButton = container.querySelector('#mg2048-continue');

    let board = createEmptyBoard();
    let score = 0;
    let bestScore = readBestScore();
    let hasWon = false;
    let keepPlaying = false;
    let gameOver = false;

    function addRandomTile() {
        const emptyCells = [];

        for (let row = 0; row < SIZE; row += 1) {
            for (let column = 0; column < SIZE; column += 1) {
                if (board[row][column] === 0) {
                    emptyCells.push({ row, column });
                }
            }
        }

        if (emptyCells.length === 0) {
            return;
        }

        const cell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        board[cell.row][cell.column] = Math.random() < 0.9 ? 2 : 4;
    }

    function canMove() {
        for (let row = 0; row < SIZE; row += 1) {
            for (let column = 0; column < SIZE; column += 1) {
                const value = board[row][column];
                if (value === 0) {
                    return true;
                }
                if (column < SIZE - 1 && value === board[row][column + 1]) {
                    return true;
                }
                if (row < SIZE - 1 && value === board[row + 1][column]) {
                    return true;
                }
            }
        }
        return false;
    }

    function updateOverlay() {
        if (hasWon && !keepPlaying) {
            overlayTitle.textContent = '2048!';
            overlayMessage.textContent = 'รวมตัวเลขได้ถึง 2048 แล้ว เยี่ยมมาก!';
            continueButton.hidden = false;
            overlayElement.hidden = false;
        } else if (gameOver) {
            overlayTitle.textContent = 'Game over';
            overlayMessage.textContent = 'ไม่มีช่องให้เลื่อนต่อแล้ว';
            continueButton.hidden = true;
            overlayElement.hidden = false;
        } else {
            overlayElement.hidden = true;
        }
    }

    function render() {
        boardElement.innerHTML = '';

        for (let row = 0; row < SIZE; row += 1) {
            for (let column = 0; column < SIZE; column += 1) {
                const value = board[row][column];
                const cell = document.createElement('div');
                cell.className = 'mg2048-cell';
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('aria-label', value === 0 ? 'empty' : String(value));

                if (value !== 0) {
                    cell.classList.add('has-tile', `tile-${Math.min(value, 2048)}`);
                    cell.textContent = String(value);
                }

                boardElement.appendChild(cell);
            }
        }

        scoreElement.textContent = String(score);
        bestElement.textContent = String(bestScore);
        updateOverlay();
    }

    function newGame() {
        board = createEmptyBoard();
        score = 0;
        hasWon = false;
        keepPlaying = false;
        gameOver = false;
        addRandomTile();
        addRandomTile();
        render();
    }

    function move(direction) {
        if (gameOver || (hasWon && !keepPlaying)) {
            return;
        }

        const before = JSON.stringify(board);
        const nextBoard = createEmptyBoard();
        let gainedThisMove = 0;

        if (direction === 'left' || direction === 'right') {
            for (let row = 0; row < SIZE; row += 1) {
                let line = board[row].slice();
                if (direction === 'right') {
                    line.reverse();
                }
                const result = slideLine(line);
                if (direction === 'right') {
                    result.line.reverse();
                }
                nextBoard[row] = result.line;
                gainedThisMove += result.gained;
            }
        } else {
            for (let column = 0; column < SIZE; column += 1) {
                let line = board.map(row => row[column]);
                if (direction === 'down') {
                    line.reverse();
                }
                const result = slideLine(line);
                if (direction === 'down') {
                    result.line.reverse();
                }
                for (let row = 0; row < SIZE; row += 1) {
                    nextBoard[row][column] = result.line[row];
                }
                gainedThisMove += result.gained;
            }
        }

        if (JSON.stringify(nextBoard) === before) {
            return;
        }

        board = nextBoard;
        score += gainedThisMove;

        if (score > bestScore) {
            bestScore = score;
            saveBestScore(bestScore);
        }

        addRandomTile();

        if (!hasWon && board.some(row => row.some(value => value >= TARGET))) {
            hasWon = true;
        }

        gameOver = !canMove();
        render();
    }

    function onClick(event) {
        const moveButton = event.target.closest('[data-move]');
        if (moveButton) {
            move(moveButton.dataset.move);
            return;
        }

        const actionButton = event.target.closest('[data-action]');
        if (!actionButton) {
            return;
        }

        if (actionButton.dataset.action === 'new') {
            newGame();
        } else if (actionButton.dataset.action === 'continue') {
            keepPlaying = true;
            render();
        }
    }

    let pointerStart = null;

    function onPointerDown(event) {
        // Touch and stylus swipes are supported; mouse users can use the arrow controls.
        if (event.pointerType === 'mouse' || !event.isPrimary) {
            return;
        }

        pointerStart = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
        };

        // Keep the gesture attached to the board if the finger moves across a tile.
        try {
            boardElement.setPointerCapture(event.pointerId);
        } catch {
            // Pointer capture is a convenience; the swipe can still be evaluated on pointerup.
        }
    }

    function onPointerUp(event) {
        if (!pointerStart || pointerStart.pointerId !== event.pointerId) {
            return;
        }

        const deltaX = event.clientX - pointerStart.x;
        const deltaY = event.clientY - pointerStart.y;
        pointerStart = null;

        const threshold = Math.max(18, Math.min(40, boardElement.clientWidth * 0.08));
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < threshold) {
            return;
        }

        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            move(deltaX > 0 ? 'right' : 'left');
        } else {
            move(deltaY > 0 ? 'down' : 'up');
        }
    }

    function onPointerCancel(event) {
        if (pointerStart?.pointerId === event.pointerId) {
            pointerStart = null;
        }
    }

    function onKeyDown(event) {
        if (!container.isConnected) {
            return;
        }

        const panel = container.closest('.mg-panel');
        if (panel && !panel.classList.contains('is-open')) {
            return;
        }

        const target = event.target;
        if (target instanceof HTMLElement && (
            target.isContentEditable ||
            ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
        )) {
            return;
        }

        const key = event.key.toLowerCase();
        const keyMap = {
            arrowup: 'up',
            w: 'up',
            arrowdown: 'down',
            s: 'down',
            arrowleft: 'left',
            a: 'left',
            arrowright: 'right',
            d: 'right',
        };

        if (keyMap[key]) {
            event.preventDefault();
            move(keyMap[key]);
        }
    }

    container.addEventListener('click', onClick);
    boardElement.addEventListener('pointerdown', onPointerDown);
    boardElement.addEventListener('pointerup', onPointerUp);
    boardElement.addEventListener('pointercancel', onPointerCancel);
    document.addEventListener('keydown', onKeyDown);

    newGame();

    return () => {
        container.removeEventListener('click', onClick);
        boardElement.removeEventListener('pointerdown', onPointerDown);
        boardElement.removeEventListener('pointerup', onPointerUp);
        boardElement.removeEventListener('pointercancel', onPointerCancel);
        document.removeEventListener('keydown', onKeyDown);
        container.innerHTML = '';
    };
}
