// Configuração do Firebase
const firebaseConfig = {
    apiKey: 'AIzaSyBR0io-r_snZTWy1pe8A0dsb4awBpANDxs',
    authDomain: 'escala-pnae.firebaseapp.com',
    databaseURL: 'https://escala-pnae-default-rtdb.firebaseio.com',
    projectId: 'escala-pnae',
    storageBucket: 'escala-pnae.firebasestorage.app',
    messagingSenderId: '289230851590',
    appId: '1:289230851590:web:a638d6c6a8409d65803d87'
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Variáveis globais
let currentUser = '';
let selectedDate = '';
let timeSlots = [];

// DOM Elements
const userNameInput = document.getElementById('user-name');
const saveNameButton = document.getElementById('save-name');
const timeSlotsContainer = document.getElementById('time-slots');
const currentDateElement = document.getElementById('current-date');

// Inicializar aplicação
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se há um nome salvo no localStorage
    const savedName = localStorage.getItem('breakTimeUserName');
    if (savedName) {
        currentUser = savedName;
        userNameInput.value = savedName;
    }
    
    // Atualizar data atual
    updateCurrentDate();
    
    // Gerar slots de horário
    generateTimeSlots();
    
    // Carregar dados do Firebase
    loadScheduleData();
    
    // Configurar listeners
    saveNameButton.addEventListener('click', saveUserName);
    
    // Verificar se é um novo dia a cada minuto
    setInterval(checkForNewDay, 60000);
});

// Atualizar data atual
function updateCurrentDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        timeZone: 'America/Sao_Paulo'
    };
    
    selectedDate = now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const formattedDate = now.toLocaleDateString('pt-BR', options);
    currentDateElement.textContent = `Hoje é ${formattedDate}`;
}

// Gerar slots de horário das 17:30 às 21:00 de 15 em 15 minutos
function generateTimeSlots() {
    timeSlots = [];
    
    // Definir horário inicial
    let currentTime = new Date();
    currentTime.setHours(17, 30, 0, 0);
    
    // Definir horário final
    const endTime = new Date();
    endTime.setHours(21, 0, 0, 0);
    
    // Gerar slots de 15 em 15 minutos
    while (currentTime <= endTime) {
        const timeString = currentTime.toTimeString().substring(0, 5);
        timeSlots.push({
            time: timeString,
            users: []
        });
        
        // Adicionar 15 minutos
        currentTime.setMinutes(currentTime.getMinutes() + 15);
    }
    
    renderTimeSlots();
}

// Renderizar slots de horário no DOM
function renderTimeSlots() {
    timeSlotsContainer.innerHTML = '';
    
    timeSlots.forEach(slot => {
        const slotElement = document.createElement('div');
        slotElement.className = 'time-slot';
        
        // Garantir que users existe e é um array
        if (!slot.users || !Array.isArray(slot.users)) {
            slot.users = [];
        }
        
        // Determinar status do slot
        let statusClass = 'available';
        let statusText = 'Disponível';
        
        if (slot.users.length === 1) {
            statusClass = 'limited';
            statusText = '1 vaga';
        } else if (slot.users.length >= 2) {
            statusClass = 'full';
            statusText = 'Lotado';
        }
        
        // Verificar se o usuário atual está neste slot
        const userInSlot = slot.users.some(user => user && user.name === currentUser);
        if (userInSlot) {
            slotElement.classList.add('selected');
        }
        
        if (slot.users.length >= 2) {
            slotElement.classList.add('full');
        }
        
        // Criar HTML dos usuários
        let usersHTML = '';
        if (slot.users && Array.isArray(slot.users)) {
            usersHTML = slot.users.map(user => {
                if (user && user.name) {
                    return `
                        <div class="user-item">
                            <span>${user.name}</span>
                            ${user.name === currentUser ? 
                                `<button class="remove-btn" data-time="${slot.time}">Remover</button>` : 
                                ''
                            }
                        </div>
                    `;
                }
                return '';
            }).join('');
        }
        
        slotElement.innerHTML = `
            <div class="time-header">
                <div class="time">${slot.time}</div>
                <div class="status ${statusClass}">${statusText}</div>
            </div>
            <div class="users-list">
                ${usersHTML}
            </div>
            ${slot.users.length < 2 ? 
                `<button class="select-btn" data-time="${slot.time}">Selecionar</button>` : 
                ''
            }
        `;
        
        timeSlotsContainer.appendChild(slotElement);
    });
    
    // Adicionar event listeners aos botões
    document.querySelectorAll('.select-btn').forEach(button => {
        button.addEventListener('click', function() {
            if (!currentUser) {
                alert('Por favor, digite seu nome primeiro.');
                userNameInput.focus();
                return;
            }
            
            const time = this.getAttribute('data-time');
            selectTimeSlot(time);
        });
    });
    
    document.querySelectorAll('.remove-btn').forEach(button => {
        button.addEventListener('click', function() {
            const time = this.getAttribute('data-time');
            removeFromTimeSlot(time);
        });
    });
}

// Salvar nome do usuário
function saveUserName() {
    const name = userNameInput.value.trim();
    
    if (!name) {
        alert('Por favor, digite seu nome.');
        return;
    }
    
    currentUser = name;
    localStorage.setItem('breakTimeUserName', name);
    alert(`Nome "${name}" salvo com sucesso!`);
    
    // Recarregar slots para atualizar a interface
    renderTimeSlots();
}

// Selecionar um slot de horário
function selectTimeSlot(time) {
    if (!currentUser) {
        alert('Por favor, digite seu nome primeiro.');
        userNameInput.focus();
        return;
    }
    
    // Remover o usuário de qualquer slot anterior
    timeSlots.forEach(slot => {
        if (slot.users && Array.isArray(slot.users)) {
            slot.users = slot.users.filter(user => user && user.name !== currentUser);
        } else {
            slot.users = [];
        }
    });
    
    // Adicionar o usuário ao slot selecionado
    const selectedSlot = timeSlots.find(slot => slot.time === time);
    if (selectedSlot) {
        // Garantir que users é um array
        if (!selectedSlot.users || !Array.isArray(selectedSlot.users)) {
            selectedSlot.users = [];
        }
        
        if (selectedSlot.users.length < 2) {
            selectedSlot.users.push({
                name: currentUser,
                timestamp: new Date().toISOString()
            });
            
            // Atualizar Firebase
            saveScheduleToFirebase();
            
            // Atualizar interface
            renderTimeSlots();
        }
    }
}

// Remover usuário de um slot
function removeFromTimeSlot(time) {
    const selectedSlot = timeSlots.find(slot => slot.time === time);
    if (selectedSlot && selectedSlot.users && Array.isArray(selectedSlot.users)) {
        selectedSlot.users = selectedSlot.users.filter(user => user && user.name !== currentUser);
        
        // Atualizar Firebase
        saveScheduleToFirebase();
        
        // Atualizar interface
        renderTimeSlots();
    }
}

// Salvar dados no Firebase
function saveScheduleToFirebase() {
    const scheduleData = {
        date: selectedDate,
        slots: timeSlots
    };
    
    database.ref(`schedules/${selectedDate.replace(/\//g, '-')}`).set(scheduleData)
        .then(() => {
            console.log('Dados salvos com sucesso no Firebase');
        })
        .catch(error => {
            console.error('Erro ao salvar dados no Firebase:', error);
        });
}

// Carregar dados do Firebase
function loadScheduleData() {
    database.ref(`schedules/${selectedDate.replace(/\//g, '-')}`).once('value')
        .then(snapshot => {
            const data = snapshot.val();
            
            if (data && data.date === selectedDate && data.slots) {
                // Atualizar slots com dados do Firebase
                timeSlots = data.slots;
                
                // Garantir que todos os slots têm a estrutura correta
                timeSlots.forEach(slot => {
                    if (!slot.users || !Array.isArray(slot.users)) {
                        slot.users = [];
                    }
                });
                
                renderTimeSlots();
            } else {
                // Se não há dados para hoje, salvar os slots vazios
                saveScheduleToFirebase();
            }
        })
        .catch(error => {
            console.error('Erro ao carregar dados do Firebase:', error);
            // Em caso de erro, usar os slots gerados localmente
            renderTimeSlots();
        });
}

// Verificar se é um novo dia
function checkForNewDay() {
    const now = new Date();
    const currentDate = now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    
    if (currentDate !== selectedDate) {
        // É um novo dia, atualizar data e recarregar dados
        updateCurrentDate();
        generateTimeSlots();
        loadScheduleData();
    }
}