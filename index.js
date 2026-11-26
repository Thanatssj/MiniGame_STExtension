import { mount2048 } from './games/game2048.js';

const ROOT_ID = 'mini-game-extension-root';

let appMounted = false;
let toastTimer = null;
let finishedTimer = null;
let activeGameCleanup = null;
let currentFilter = 'all';

const games = [
    {
        id: '2048',
        title: '2048',
        category: 'puzzle',
        description: 'รวมตัวเลขให้ได้ 2048',
        icon: '2048',
        mount: mount2048,
    },
];

function mountApp() {
    if (appMounted || document.getElementById(ROOT_ID)) {
        return;
    }

    appMounted = true;

    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.innerHTML = `
        <button class="mg-launcher" id="mg-launcher" type="button" aria-expanded="false" aria-controls="mg-panel">
            <span class="mg-launcher-icon" aria-hidden="true">🎮</span>
            <span>Mini Games</span>
            <span class="mg-launcher-status" aria-hidden="true"></span>
        </button>

        <section class="mg-panel" id="mg-panel" aria-hidden="true" aria-label="Mini Games">
            <header class="mg-header">
                <div class="mg-header-title">
                    <span class="mg-header-icon" aria-hidden="true">🎮</span>
                    <div>
                        <h2>Mini Games</h2>
                        <p id="mg-status-text">พร้อมเล่น</p>
                    </div>
                </div>
                <button class="mg-icon-button" id="mg-close" type="button" aria-label="ปิดหน้าต่าง">×</button>
            </header>

            <main class="mg-content">
                <section class="mg-library-view" id="mg-library-view">
                    <div class="mg-section-heading">
                        <div>
                            <h3>คลังเกม</h3>
                            <p>เลือกเกมที่อยากเล่นระหว่างรอ</p>
                        </div>
                        <span class="mg-game-count" id="mg-game-count">1 GAME</span>
                    </div>

                    <nav class="mg-tabs" aria-label="หมวดหมู่เกม">
                        <button class="mg-tab is-active" type="button" data-filter="all" aria-selected="true">ทั้งหมด</button>
                        <button class="mg-tab" type="button" data-filter="puzzle" aria-selected="false">Puzzle</button>
                        <button class="mg-tab" type="button" data-filter="arcade" aria-selected="false">Arcade</button>
                    </nav>

                    <div class="mg-game-list" id="mg-game-list"></div>
                    <p class="mg-library-note">เกมใหม่สามารถเพิ่มเข้ามาในโฟลเดอร์ games ได้ในอนาคต</p>
                </section>

                <section class="mg-game-view" id="mg-game-view" hidden>
                    <div class="mg-game-topbar">
                        <button class="mg-back-button" id="mg-back" type="button">
                            <span aria-hidden="true">←</span> เกมทั้งหมด
                        </button>
                        <span class="mg-playing-label">NOW PLAYING</span>
                    </div>
                    <div id="mg-game-mount" class="mg-game-mount"></div>
                </section>
            </main>
        </section>

        <div class="mg-toast" id="mg-toast" role="status" aria-live="polite"></div>
    `;

    document.body.appendChild(root);

    const launcher = root.querySelector('#mg-launcher');
    const panel = root.querySelector('#mg-panel');
    let menuItem = null;

    function getTriggers() {
        return [launcher, menuItem].filter(Boolean);
    }

    function mountExtensionsMenuItem() {
        const menu = document.querySelector('#extensionsMenu');
        if (!menu || menu.querySelector('#mg-extension-menu-item')) {
            return Boolean(menu?.querySelector('#mg-extension-menu-item'));
        }

        menuItem = document.createElement('div');
        menuItem.id = 'mg-extension-menu-item';
        menuItem.className = 'list-group-item flex-container flexGap5';
        menuItem.setAttribute('role', 'button');
        menuItem.setAttribute('tabindex', '0');
        menuItem.setAttribute('title', 'Open MiniGame');
        menuItem.innerHTML = `
            <div class="extensionsMenuExtensionButton fa-solid fa-gamepad" aria-hidden="true"></div>
            <span class="mg-menu-label">MiniGame</span>
            <span class="mg-menu-status" aria-hidden="true"></span>
        `;
        menuItem.addEventListener('click', () => {
            if (panel.classList.contains('is-open')) {
                closePanel();
            } else {
                openPanel();
            }
        });
        menuItem.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (panel.classList.contains('is-open')) {
                    closePanel();
                } else {
                    openPanel();
                }
            }
        });
        menu.prepend(menuItem);
        root.classList.add('mg-in-sillytavern');
        return true;
    }

    function watchForExtensionsMenu() {
        if (mountExtensionsMenuItem()) {
            return;
        }

        const observer = new MutationObserver(() => {
            if (mountExtensionsMenuItem()) {
                observer.disconnect();
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    const closeButton = root.querySelector('#mg-close');
    const backButton = root.querySelector('#mg-back');
    const libraryView = root.querySelector('#mg-library-view');
    const gameView = root.querySelector('#mg-game-view');
    const gameMount = root.querySelector('#mg-game-mount');
    const gameList = root.querySelector('#mg-game-list');
    const statusText = root.querySelector('#mg-status-text');
    const toast = root.querySelector('#mg-toast');
    const tabs = [...root.querySelectorAll('.mg-tab')];

    function openPanel() {
        panel.classList.add('is-open');
        panel.setAttribute('aria-hidden', 'false');
        launcher?.setAttribute('aria-expanded', 'true');
        getTriggers().forEach(trigger => trigger.classList.remove('has-notification', 'is-finished'));
        if (menuItem) {
            menuItem.setAttribute('aria-label', 'MiniGame');
            menuItem.title = 'Open MiniGame';
        }
    }

    function closePanel() {
        panel.classList.remove('is-open');
        panel.setAttribute('aria-hidden', 'true');
        launcher?.setAttribute('aria-expanded', 'false');
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('is-visible');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.classList.remove('is-visible');
        }, 4200);
    }

    function renderLibrary() {
        const visibleGames = games.filter(game => currentFilter === 'all' || game.category === currentFilter);
        root.querySelector('#mg-game-count').textContent = `${visibleGames.length} GAME${visibleGames.length === 1 ? '' : 'S'}`;

        if (visibleGames.length === 0) {
            gameList.innerHTML = `
                <div class="mg-empty-state">
                    <span aria-hidden="true">🧩</span>
                    <strong>ยังไม่มีเกมในหมวดนี้</strong>
                    <p>เพิ่มเกมใหม่ได้ในอนาคต</p>
                </div>
            `;
            return;
        }

        gameList.innerHTML = visibleGames.map(game => `
            <button class="mg-game-card" type="button" data-game-id="${game.id}">
                <span class="mg-game-card-icon" aria-hidden="true">${game.icon}</span>
                <span class="mg-game-card-copy">
                    <strong>${game.title}</strong>
                    <small>${game.category.toUpperCase()} · ${game.description}</small>
                </span>
                <span class="mg-card-arrow" aria-hidden="true">›</span>
            </button>
        `).join('');
    }

    function showLibrary() {
        if (typeof activeGameCleanup === 'function') {
            activeGameCleanup();
            activeGameCleanup = null;
        }
        gameMount.innerHTML = '';
        gameView.hidden = true;
        libraryView.hidden = false;
    }

    function launchGame(gameId) {
        const game = games.find(item => item.id === gameId);
        if (!game) {
            return;
        }

        if (typeof activeGameCleanup === 'function') {
            activeGameCleanup();
        }

        libraryView.hidden = true;
        gameView.hidden = false;
        gameMount.innerHTML = '';
        activeGameCleanup = game.mount(gameMount);
    }

    launcher.addEventListener('click', () => {
        if (panel.classList.contains('is-open')) {
            closePanel();
        } else {
            openPanel();
        }
    });

    closeButton.addEventListener('click', closePanel);
    backButton.addEventListener('click', showLibrary);

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            currentFilter = tab.dataset.filter;
            tabs.forEach(item => {
                const selected = item === tab;
                item.classList.toggle('is-active', selected);
                item.setAttribute('aria-selected', String(selected));
            });
            renderLibrary();
        });
    });

    gameList.addEventListener('click', event => {
        const card = event.target.closest('[data-game-id]');
        if (card) {
            launchGame(card.dataset.gameId);
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && panel.classList.contains('is-open')) {
            closePanel();
        }
    });

    renderLibrary();

    // The same UI can run in preview.html without SillyTavern.
    root.classList.add('mg-mounted');
    if (!globalThis.SillyTavern?.getContext) {
        root.classList.add('mg-standalone');
    } else {
        // In SillyTavern, use its native Extensions menu instead of a floating launcher.
        watchForExtensionsMenu();
    }

    // Keep the Extensions-menu entry (or standalone preview launcher) in sync with generation events.
    const context = globalThis.SillyTavern?.getContext?.();
    if (context?.eventSource && context?.event_types) {
        const { eventSource, event_types } = context;

        if (event_types.GENERATION_STARTED) {
            eventSource.on(event_types.GENERATION_STARTED, () => {
                getTriggers().forEach(trigger => {
                    trigger.classList.remove('has-notification', 'is-finished');
                    trigger.classList.add('is-generating');
                });
                if (menuItem) {
                    menuItem.title = 'AI กำลังตอบ...';
                }
                statusText.textContent = 'AI กำลังตอบ...';
                window.clearTimeout(finishedTimer);
            });
        }

        const finishGeneration = () => {
            getTriggers().forEach(trigger => {
                trigger.classList.remove('is-generating');
                trigger.classList.add('is-finished', 'has-notification');
            });
            if (menuItem) {
                menuItem.title = 'AI ตอบเสร็จแล้ว · กดเพื่อเปิด MiniGame';
            }
            statusText.textContent = 'AI ตอบเสร็จแล้ว';
            showToast('AI ตอบเสร็จแล้ว · กลับมาเล่นเกมต่อได้เลย');

            window.clearTimeout(finishedTimer);
            finishedTimer = window.setTimeout(() => {
                getTriggers().forEach(trigger => trigger.classList.remove('is-finished'));
                if (menuItem && !menuItem.classList.contains('has-notification')) {
                    menuItem.title = 'Open MiniGame';
                }
                if (!panel.classList.contains('is-open')) {
                    statusText.textContent = 'พร้อมเล่น';
                }
            }, 5200);
        };

        if (event_types.GENERATION_ENDED) {
            eventSource.on(event_types.GENERATION_ENDED, finishGeneration);
        }
        if (event_types.GENERATION_STOPPED) {
            eventSource.on(event_types.GENERATION_STOPPED, finishGeneration);
        }
    }
}

function initialize() {
    if (appMounted || document.getElementById(ROOT_ID)) {
        return;
    }

    const context = globalThis.SillyTavern?.getContext?.();
    const eventTypes = context?.event_types;
    const eventSource = context?.eventSource;

    if (eventSource && eventTypes?.APP_READY) {
        // Defer DOM setup so the APP_READY event handler stays lightweight.
        eventSource.on(eventTypes.APP_READY, () => window.setTimeout(mountApp, 0));
    } else {
        mountApp();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
    initialize();
}
