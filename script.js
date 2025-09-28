// =================================================================
// 1. LÓGICA DE ROTACIÓN DE TURNOS
// =================================================================

// La fecha de referencia es Sábado, 27 de septiembre de 2025 (DÍA 0)
const START_DATE = new Date('2025-09-27T12:00:00'); // Usamos el mediodía para evitar problemas de zona horaria
const DURATION_MS_PER_DAY = 1000 * 60 * 60 * 24;

// Rangos de Turno Día (10 motos por día, ciclo de 5 días)
const DAY_RANGES = [
    { start: 41, end: 50 }, // Día 0: Sábado 27
    { start: 1, end: 10 },  // Día 1: Domingo 28
    { start: 11, end: 20 }, // Día 2: Lunes 29
    { start: 21, end: 30 }, // Día 3: Martes 30
    { start: 31, end: 40 }, // Día 4: Miércoles 1
];

// Rangos de Turno Noche (6 motos por día, ciclo de 9 días para cubrir 50 motos)
const NIGHT_RANGES = [
    { start: 15, end: 20 }, // Día 0: Sábado 27
    { start: 21, end: 26 }, // Día 1: Domingo 28
    { start: 27, end: 32 }, // Día 2: Lunes 29
    { start: 33, end: 38 }, // Día 3: Martes 30
    { start: 39, end: 44 }, // Día 4: Miércoles 1
    { start: 45, end: 50 }, // Día 5: Jueves 2
    { start: 1, end: 6 },   // Día 6: Viernes 3
    { start: 7, end: 12 },  // Día 7: Sábado 4
    { start: 13, end: 18 }, // Día 8: Domingo 5
];


/**
 * Calcula los turnos (día y noche) para una fecha dada.
 * @param {Date} date - La fecha a consultar.
 * @returns {{day: {start: number, end: number}, night: {start: number, end: number}}}
 */
function calculateShifts(date) {
    const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const startDate = new Date(START_DATE.getFullYear(), START_DATE.getMonth(), START_DATE.getDate());
    
    // Calcular la diferencia de días entre la fecha de consulta y la fecha de inicio
    const diffTime = today.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffTime / DURATION_MS_PER_DAY);

    // Determinar el índice de la rotación
    const dayIndex = diffDays % DAY_RANGES.length; 
    const nightIndex = diffDays % NIGHT_RANGES.length; 
    
    // Manejar casos donde el índice es negativo (si la fecha consultada es anterior a la de inicio)
    const normalizedDayIndex = (dayIndex < 0) ? DAY_RANGES.length + dayIndex : dayIndex;
    const normalizedNightIndex = (nightIndex < 0) ? NIGHT_RANGES.length + nightIndex : nightIndex;

    return {
        day: DAY_RANGES[normalizedDayIndex],
        night: NIGHT_RANGES[normalizedNightIndex],
    };
}


/**
 * Genera el HTML de los botones de motos para un rango dado y los pinta en el contenedor.
 * @param {number} start - Número de moto inicial.
 * @param {number} end - Número de moto final.
 * @param {string} containerId - ID del contenedor donde se pintarán las motos.
 */
function renderMotos(start, end, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';
    let html = '';
    
    // Asignar la clase de color (día/noche)
    const activeClass = (containerId === 'dayShiftMotos') ? 'day-active' : 'night-active';

    // Obtener la moto del usuario logueado desde localStorage (si existe)
    const loggedInMoto = parseInt(localStorage.getItem('loggedInMoto'), 10) || null;

    // Llenar el rango de motos
    for (let i = start; i <= end; i++) {
        let classes = `moto-btn ${activeClass} moto-${i}`;
        
        // Marcar la moto del usuario logueado si está en el turno
        if (i === loggedInMoto) {
            classes += ' my-moto';
        }
        
        html += `<div class="${classes}">${i}</div>`;
    }
    
    container.innerHTML = html;
}


/**
 * Función principal que actualiza la interfaz con los turnos correctos.
 * @param {Date} date - Fecha para la cual se calcularán los turnos.
 */
function updateShifts(date) {
    const { day, night } = calculateShifts(date);
    const loggedInMoto = parseInt(localStorage.getItem('loggedInMoto'), 10) || null;
    
    // 1. Renderizar los turnos en el Dashboard principal
    renderMotos(day.start, day.end, 'dayShiftMotos');
    renderMotos(night.start, night.end, 'nightShiftMotos');
    
    // 2. Actualizar la fecha visible
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').textContent = date.toLocaleDateString('es-ES', options);

    // 3. Actualizar el estado de la moto logueada (MI ESTADO)
    const myMotoNumElement = document.getElementById('myMotoNum');
    const myTurnStatusElement = document.getElementById('myTurnStatus');
    const myStatusIndicator = document.getElementById('myStatusIndicator');

    if (myMotoNumElement) myMotoNumElement.textContent = loggedInMoto || 'N/A';
    if (myStatusIndicator) myStatusIndicator.className = 'status-indicator inactive'; // Reset

    if (loggedInMoto) {
        let isDayShift = (loggedInMoto >= day.start && loggedInMoto <= day.end);
        let isNightShift = (loggedInMoto >= night.start && loggedInMoto <= night.end);
        
        if (isDayShift || isNightShift) {
            if (myStatusIndicator) myStatusIndicator.classList.remove('inactive');
            if (myStatusIndicator) myStatusIndicator.classList.add('active');
            
            let statusText = '¡TIENES TURNO HOY! ';
            if (isDayShift) statusText += `(DÍA: ${day.start}-${day.end})`;
            if (isNightShift) statusText += (isDayShift ? ' y ' : '') + `(NOCHE: ${night.start}-${night.end})`;
            
            if (myTurnStatusElement) myTurnStatusElement.textContent = statusText;
            
        } else {
            if (myStatusIndicator) myStatusIndicator.classList.add('inactive');
            if (myStatusIndicator) myStatusIndicator.classList.remove('active');
            if (myTurnStatusElement) myTurnStatusElement.textContent = '¡HOY NO TE TOCA! Estás LIBRE.';
        }
    } else {
        if (myTurnStatusElement) myTurnStatusElement.textContent = 'Inicia sesión para ver tu estado.';
    }
    
    // 4. Generar la lista de próximos turnos
    updateUpcomingShifts();
    
    // 5. Actualizar estadísticas (simulado)
    const dayMotos = day.end - day.start + 1;
    const nightMotos = night.end - night.start + 1;
    const totalMotos = 50;
    const freeMotos = totalMotos - dayMotos - nightMotos;
    
    document.getElementById('dayMotos').textContent = dayMotos;
    document.getElementById('nightMotos').textContent = nightMotos;
    document.getElementById('freeMotos').textContent = freeMotos;
}

/**
 * Actualiza el panel de Próximos Turnos (próximos 7 días)
 */
function updateUpcomingShifts() {
    const upcomingList = document.getElementById('upcomingShifts');
    if (!upcomingList) return;

    upcomingList.innerHTML = '';
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
        const nextDate = new Date(today);
        nextDate.setDate(today.getDate() + i);
        
        const { day, night } = calculateShifts(nextDate);
        const dayName = nextDate.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });

        upcomingList.innerHTML += `
            <div class="upcoming-item">
                <span class="upcoming-date">${dayName}:</span> 
                <span class="upcoming-day">D: ${day.start}-${day.end}</span> | 
                <span class="upcoming-night">N: ${night.start}-${night.end}</span>
            </div>
        `;
    }
}


// =================================================================
// 2. FUNCIONALIDAD DEL SISTEMA (Uptime y Alertas)
// =================================================================

let startTime; // Para guardar cuándo se inició la sesión
let uptimeInterval; // Para el contador de tiempo

/**
 * Función para formatear milisegundos a HH:MM:SS
 */
function formatUptime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const seconds = totalSeconds % 60;
    const minutes = Math.floor(totalSeconds / 60) % 60;
    const hours = Math.floor(totalSeconds / 3600);
    
    const pad = (num) => String(num).padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Inicia el contador de tiempo en línea (Uptime).
 */
function startUptimeCounter() {
    // Guarda el tiempo de inicio (solo si no existe ya)
    if (!startTime) {
        startTime = Date.now();
    }
    
    const uptimeElement = document.getElementById('uptime');
    
    // Detiene cualquier intervalo anterior para evitar duplicados
    if (uptimeInterval) {
        clearInterval(uptimeInterval);
    }
    
    // Inicia el nuevo intervalo
    uptimeInterval = setInterval(() => {
        const currentTime = Date.now();
        const elapsed = currentTime - startTime;
        if (uptimeElement) {
            uptimeElement.textContent = formatUptime(elapsed);
        }
    }, 1000);
}

/**
 * Simula la carga de notificaciones y las pinta.
 */
function loadNotifications() {
    const notificationList = document.getElementById('notificationList');
    if (!notificationList) return;

    notificationList.innerHTML = ''; // Limpiar notificaciones anteriores
    
    const notifications = [
        { type: 'warning', text: 'ALERTA: Moto 45 ha reportado un retraso en la entrega del turno.', time: '20:15' },
        { type: 'info', text: 'INFO: El sistema de turnos fue actualizado a la versión v2.1.0.', time: '18:00' },
        { type: 'error', text: 'CRÍTICO: Baja en la presión del sistema. Contactar supervisor.', time: '17:45' },
        { type: 'info', text: 'NOTICIA: El turno de la Moto 13 ha sido transferido a la 14.', time: '16:00' },
    ];

    notifications.forEach(notif => {
        notificationList.innerHTML += `
            <div class="notification-item ${notif.type}">
                <span class="notification-time">${notif.time}</span>
                ${notif.text}
            </div>
        `;
    });
    
    // Añadir un mensaje si no hay notificaciones
    if (notifications.length === 0) {
        notificationList.innerHTML = '<p class="info-item">No hay notificaciones pendientes.</p>';
    }
}


// =================================================================
// 3. MANEJO DE LA INTERFAZ Y EVENTOS
// =================================================================

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const loginScreen = document.getElementById('loginScreen');
    const mainScreen = document.getElementById('mainScreen');
    const logoutBtn = document.getElementById('logoutBtn');
    const queryBtn = document.getElementById('queryBtn');
    const queryDateInput = document.getElementById('queryDate');
    const refreshBtn = document.getElementById('refreshBtn');
    const notificationBtn = document.getElementById('notificationBtn');
    const notificationPanel = document.getElementById('notificationPanel');
    const closeNotificationsBtn = document.getElementById('closeNotifications');

    
    /**
     * Función que inicializa el dashboard (se llama al iniciar sesión o al cargar)
     */
    function initializeDashboard() {
        startUptimeCounter(); // Iniciar el contador
        updateShifts(new Date()); // Cargar los turnos de hoy
        loadNotifications(); // Cargar las notificaciones
        document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString('es-ES');
    }

    // Manejar el login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const motoNumber = document.getElementById('motoNumber').value;
        
        // Guardar la moto en el almacenamiento local para que esté disponible en las funciones
        localStorage.setItem('loggedInMoto', motoNumber);
        localStorage.setItem('loggedInUser', username);

        // Ocultar login y mostrar dashboard
        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        
        // Actualizar datos del header
        document.getElementById('userWelcome').textContent = `${username} | `;
        document.getElementById('userMoto').textContent = `Moto #${motoNumber}`;
        
        initializeDashboard();
    });

    // Manejar el logout
    logoutBtn.addEventListener('click', () => {
        // Detener el contador de Uptime
        clearInterval(uptimeInterval);
        startTime = null; // Reiniciar el tiempo de inicio
        
        // Limpiar el estado de sesión
        localStorage.removeItem('loggedInMoto');
        localStorage.removeItem('loggedInUser');

        mainScreen.classList.add('hidden');
        loginScreen.classList.remove('hidden');
        document.getElementById('loginForm').reset();
    });

    // Manejar el botón ACTUALIZAR
    refreshBtn.addEventListener('click', () => {
        // Poner un efecto visual de carga
        const systemPanel = document.querySelector('.system-panel');
        systemPanel.classList.add('loading');
        
        // Simular un retraso de carga y actualizar los datos
        setTimeout(() => {
            initializeDashboard(); // Actualiza turnos, uptime (sin reiniciar), y notificaciones
            systemPanel.classList.remove('loading');
        }, 800);
    });
    
    // Manejar el botón ALERTAS (Mostrar/Ocultar el panel)
    notificationBtn.addEventListener('click', () => {
        notificationPanel.classList.toggle('hidden');
    });

    // Manejar el botón de cerrar en el panel de notificaciones
    closeNotificationsBtn.addEventListener('click', () => {
        notificationPanel.classList.add('hidden');
    });

    // Función para consultar turnos por fecha
    queryBtn.addEventListener('click', () => {
        const dateValue = queryDateInput.value;
        const resultsDiv = document.getElementById('queryResults');
        resultsDiv.innerHTML = ''; // Limpiar resultados anteriores

        if (dateValue) {
            const queryDate = new Date(dateValue + 'T12:00:00'); 
            const { day, night } = calculateShifts(queryDate);
            
            resultsDiv.innerHTML = `
                <p>Turnos para el ${queryDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}:</p>
                <p class="upcoming-day">DÍA: Motos <strong>${day.start} – ${day.end}</strong></p>
                <p class="upcoming-night">NOCHE: Motos <strong>${night.start} – ${night.end}</strong></p>
                <hr>
                <p class="query-info">Los turnos principales están fijos en la fecha de hoy, ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}.</p>
            `;
            
        } else {
             resultsDiv.innerHTML = '<p class="error-state">Por favor, selecciona una fecha.</p>';
        }
    });

    // Código para re-cargar el estado si el usuario no ha hecho logout (simulación)
    const storedMoto = localStorage.getItem('loggedInMoto');
    const storedUser = localStorage.getItem('loggedInUser');
    
    if (storedMoto && storedUser) {
        document.getElementById('userWelcome').textContent = `${storedUser} | `;
        document.getElementById('userMoto').textContent = `Moto #${storedMoto}`;
        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        initializeDashboard();
    } else {
        // Muestra la animación de inicio al cargar la página si no hay sesión
        const bootLines = document.querySelectorAll('.boot-line');
        bootLines.forEach((line, index) => {
            line.style.animationDelay = `${0.5 + index * 0.5}s`;
        });
    }
});