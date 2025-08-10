let currentSelected = 0;
let menuOpen = false;
const OPTION_HEIGHT = 45; // Hauteur fixe de chaque option
const MAX_VISIBLE_OPTIONS = 7; // Nombre optimal d'options visibles

// Gestion des messages NUI
window.addEventListener('message', (event) => {
    const data = event.data;

    switch(data.action) {
        case 'setVisible':
            handleVisibility(data.visible);
            break;
        case 'updateUI':
            handleUIUpdate(data);
            break;
        case 'toggleMenu':
            handleMenuToggle(data);
            break;
    }
});

// Contrôle de visibilité
function handleVisibility(visible) {
    const uiElement = document.getElementById('speedlimiter-ui');
    if (uiElement) {
        uiElement.style.display = visible ? 'flex' : 'none';
    }
}

// Mise à jour de l'interface
function handleUIUpdate(data) {
    const speedValue = document.getElementById('speedValue');
    const statusContainer = document.querySelector('.status-container');
    
    speedValue.textContent = data.active ? `${data.speed} km/h` : "OFF";
    statusContainer.classList.toggle('active', data.active);
    
    if (data.visible !== undefined) {
        handleVisibility(data.visible);
    }
}

// Gestion du menu
function handleMenuToggle(data) {
    const menu = document.getElementById('speed-menu');
    const optionsContainer = document.getElementById('speedOptions');
    
    menuOpen = data.show;
    
    if (menuOpen) {
        renderMenuOptions(optionsContainer, data.speeds);
        adjustMenuHeight(optionsContainer, data.speeds.length);
        menu.classList.add('visible');
    } else {
        menu.classList.remove('visible');
    }
}

// Rendu des options
function renderMenuOptions(container, speeds) {
    container.innerHTML = '';
    
    speeds.forEach((speed, index) => {
        const option = document.createElement('div');
        option.className = `menu-option ${index === currentSelected ? 'selected' : ''}`;
        option.textContent = `${speed} km/h`;
        option.dataset.index = index;
        option.addEventListener('click', () => handleOptionSelect(index));
        container.appendChild(option);
    });
}

// Ajustement dynamique de la hauteur
function adjustMenuHeight(container, optionCount) {
    const menu = document.getElementById('speed-menu');
    const headerHeight = document.querySelector('.menu-header').offsetHeight;
    const visibleOptions = Math.min(optionCount, MAX_VISIBLE_OPTIONS);
    const totalHeight = headerHeight + (visibleOptions * OPTION_HEIGHT);
    
    menu.style.height = `${totalHeight}px`;
    container.style.maxHeight = `${visibleOptions * OPTION_HEIGHT}px`;
}

// Sélection d'option
function handleOptionSelect(index) {
    currentSelected = index;
    postData('selectSpeed', { index });
    highlightSelectedOption();
}

// Navigation clavier
document.addEventListener('keydown', (e) => {
    if (!menuOpen) return;
    
    const options = document.querySelectorAll('.menu-option');
    if (!options.length) return;

    const keyActions = {
        'ArrowUp': () => navigateOptions(-1, options),
        'ArrowDown': () => navigateOptions(1, options),
        'Enter': () => confirmSelection(options),
        'Escape': closeMenu
    };

    if (keyActions[e.key]) {
        e.preventDefault();
        keyActions[e.key]();
    }
});

// Navigation dans les options
function navigateOptions(direction, options) {
    options[currentSelected].classList.remove('selected');
    currentSelected = (currentSelected + direction + options.length) % options.length;
    highlightSelectedOption();
    ensureOptionVisible(options[currentSelected]);
}

// Mise en évidence de la sélection
function highlightSelectedOption() {
    const options = document.querySelectorAll('.menu-option');
    options.forEach((opt, idx) => {
        opt.classList.toggle('selected', idx === currentSelected);
    });
}

// Confirmation de sélection
function confirmSelection(options) {
    if (options[currentSelected]) {
        postData('selectSpeed', { index: currentSelected });
    }
}

// Fermeture du menu
function closeMenu() {
    postData('closeMenu', {});
}

// Assure la visibilité de l'option
function ensureOptionVisible(option) {
    option.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
    });
}

// Fonction utilitaire pour les requêtes
function postData(endpoint, body) {
    fetch(`https://${GetParentResourceName()}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    handleVisibility(false);
});