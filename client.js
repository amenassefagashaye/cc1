// Bingo Game Client
class BingoGameClient {
    constructor() {
        this.socket = null;
        this.playerId = null;
        this.playerName = "Guest";
        this.playerAvatar = "👤";
        this.currentRoom = null;
        this.currentBoard = null;
        this.isAdmin = false;
        this.balance = 0;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        
        this.init();
    }
    
    init() {
        this.loadPlayerData();
        this.setupEventListeners();
        this.connectWebSocket();
        this.setupAudio();
    }
    
    loadPlayerData() {
        const savedName = localStorage.getItem('bingo_player_name');
        const savedAvatar = localStorage.getItem('bingo_player_avatar');
        
        if (savedName) {
            this.playerName = savedName;
            document.getElementById('playerName').value = savedName;
        }
        
        if (savedAvatar) {
            this.playerAvatar = savedAvatar;
            document.getElementById('playerAvatar').value = savedAvatar;
        }
    }
    
    savePlayerData() {
        localStorage.setItem('bingo_player_name', this.playerName);
        localStorage.setItem('bingo_player_avatar', this.playerAvatar);
    }
    
    setupEventListeners() {
        // Auto-save player info
        document.getElementById('playerName').addEventListener('change', (e) => {
            this.playerName = e.target.value || "Guest";
        });
        
        document.getElementById('playerAvatar').addEventListener('change', (e) => {
            this.playerAvatar = e.target.value;
        });
        
        // Chat input
        document.getElementById('chatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.sendChatMessage();
            }
        });
        
        // Window events
        window.addEventListener('beforeunload', () => {
            if (this.socket && this.socket.readyState === WebSocket.OPEN) {
                this.socket.close();
            }
        });
    }
    
    setupAudio() {
        this.audio = {
            call: document.getElementById('callSound'),
            win: document.getElementById('winSound'),
            join: document.getElementById('joinSound')
        };
    }
    
    connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;
        
        console.log('Connecting to WebSocket:', wsUrl);
        
        this.socket = new WebSocket(wsUrl);
        
        this.socket.onopen = () => this.onSocketOpen();
        this.socket.onmessage = (event) => this.onSocketMessage(event);
        this.socket.onclose = () => this.onSocketClose();
        this.socket.onerror = (error) => this.onSocketError(error);
    }
    
    onSocketOpen() {
        console.log('WebSocket connected');
        this.updateConnectionStatus(true);
        this.reconnectAttempts = 0;
        
        // Send player info
        this.send({
            type: 'update_player',
            name: this.playerName,
            avatar: this.playerAvatar
        });
    }
    
    onSocketMessage(event) {
        try {
            const data = JSON.parse(event.data);
            this.handleMessage(data);
        } catch (error) {
            console.error('Error parsing message:', error);
        }
    }
    
    onSocketClose() {
        console.log('WebSocket disconnected');
        this.updateConnectionStatus(false);
        
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = Math.min(30000, 1000 * Math.pow(2, this.reconnectAttempts));
            
            console.log(`Reconnecting in ${delay}ms...`);
            setTimeout(() => this.connectWebSocket(), delay);
        }
    }
    
    onSocketError(error) {
        console.error('WebSocket error:', error);
    }
    
    updateConnectionStatus(connected) {
        const element = document.getElementById('connectionStatus');
        if (connected) {
            element.textContent = '✅ Connected to game server';
            element.className = 'connection-status connected';
        } else {
            element.textContent = '🔌 Disconnected. Reconnecting...';
            element.className = 'connection-status disconnected';
        }
    }
    
    send(data) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(data));
        } else {
            console.error('WebSocket not open');
        }
    }
    
    handleMessage(data) {
        switch (data.type) {
            case 'welcome':
                this.handleWelcome(data);
                break;
            case 'lobby_update':
                this.handleLobbyUpdate(data);
                break;
            case 'room_created':
                this.handleRoomCreated(data);
                break;
            case 'room_joined':
                this.handleRoomJoined(data);
                break;
            case 'room_update':
                this.handleRoomUpdate(data);
                break;
            case 'player_joined':
                this.handlePlayerJoined(data);
                break;
            case 'player_left':
                this.handlePlayerLeft(data);
                break;
            case 'game_started':
                this.handleGameStarted(data);
                break;
            case 'game_reset':
                this.handleGameReset(data);
                break;
            case 'number_called':
                this.handleNumberCalled(data);
                break;
            case 'board_assigned':
                this.handleBoardAssigned(data);
                break;
            case 'board_update':
                this.handleBoardUpdate(data);
                break;
            case 'board_updated':
                this.handleBoardUpdated(data);
                break;
            case 'player_won':
                this.handlePlayerWon(data);
                break;
            case 'chat_message':
                this.handleChatMessage(data);
                break;
            case 'admin_status':
                this.handleAdminStatus(data);
                break;
            case 'system_stats':
                this.handleSystemStats(data);
                break;
            case 'system_message':
                this.handleSystemMessage(data);
                break;
            case 'payment_success':
                this.handlePaymentSuccess(data);
                break;
            case 'withdraw_success':
                this.handleWithdrawSuccess(data);
                break;
            case 'error':
                this.handleError(data);
                break;
        }
    }
    
    // Message Handlers
    handleWelcome(data) {
        this.playerId = data.playerId;
        console.log('Welcome! Player ID:', this.playerId);
    }
    
    handleLobbyUpdate(data) {
        this.updateLobbyStats(data.stats);
        this.updateRoomList(data.rooms || []);
    }
    
    handleRoomCreated(data) {
        this.currentRoom = data.room;
        this.showPage(2);
        this.updateRoomInfo(data.room);
        this.showNotification('ክፍል ተፈጥሯል!', 'success');
    }
    
    handleRoomJoined(data) {
        this.currentRoom = data.room;
        this.showPage(2);
        this.updateRoomInfo(data.room);
        this.updatePlayersList(data.players || []);
        this.playSound('join');
    }
    
    handleRoomUpdate(data) {
        this.updateRoomInfo(data.room);
        if (data.players) {
            this.updatePlayersList(data.players);
        }
    }
    
    handlePlayerJoined(data) {
        this.updatePlayersList(data.players || []);
        this.addChatMessage({
            type: 'system',
            sender: 'System',
            message: `${data.player.name} ተገናኝቷል`
        });
        this.playSound('join');
    }
    
    handlePlayerLeft(data) {
        this.updatePlayersList(data.players || []);
        this.addChatMessage({
            type: 'system',
            sender: 'System',
            message: 'አንድ ተጫዋች ተለይቷል'
        });
    }
    
    handleGameStarted(data) {
        if (this.currentRoom) {
            this.currentRoom.status = 'playing';
            this.updateRoomInfo(this.currentRoom);
            this.addChatMessage({
                type: 'system',
                sender: 'System',
                message: 'ጨዋታው ተጀምሯል!'
            });
        }
    }
    
    handleGameReset(data) {
        if (this.currentRoom) {
            this.currentRoom.status = 'waiting';
            this.updateRoomInfo(this.currentRoom);
            this.addChatMessage({
                type: 'system',
                sender: 'System',
                message: 'ጨዋታው ተሰርዟል'
            });
        }
    }
    
    handleNumberCalled(data) {
        this.updateCurrentNumber(data.display);
        this.addCalledNumber(data.display);
        this.playSound('call');
    }
    
    handleBoardAssigned(data) {
        this.currentBoard = data.board;
        this.renderPlayerBoard(data.board);
    }
    
    handleBoardUpdate(data) {
        this.currentBoard = data.board;
        this.updatePlayerBoard(data.board);
    }
    
    handleBoardUpdated(data) {
        // Update other player's board
        if (data.playerId !== this.playerId) {
            this.updateOtherPlayerBoard(data.playerId, data.board);
        }
    }
    
    handlePlayerWon(data) {
        this.showWinnerNotification(data);
        this.playSound('win');
    }
    
    handleChatMessage(data) {
        this.addChatMessage({
            type: 'player',
            sender: data.playerName,
            avatar: data.avatar,
            message: data.message,
            timestamp: data.timestamp
        });
    }
    
    handleAdminStatus(data) {
        this.isAdmin = data.isAdmin;
        if (this.isAdmin) {
            this.showAdminControls();
        }
    }
    
    handleSystemStats(data) {
        this.updateSystemStats(data.stats);
    }
    
    handleSystemMessage(data) {
        this.addChatMessage({
            type: 'system',
            sender: 'System',
            message: data.message
        });
    }
    
    handlePaymentSuccess(data) {
        this.balance = data.balance;
        this.updateBalance();
        this.showNotification(`${data.amount} ብር ተከፍሏል!`, 'success');
    }
    
    handleWithdrawSuccess(data) {
        this.balance = data.balance;
        this.updateBalance();
        this.showNotification(`${data.amount} ብር ተወግዷል!`, 'success');
    }
    
    handleError(data) {
        this.showNotification(data.message, 'error');
    }
    
    // UI Update Methods
    updateLobbyStats(stats) {
        document.getElementById('onlinePlayers').textContent = stats.onlinePlayers || 0;
        document.getElementById('activeGames').textContent = stats.activeGames || 0;
        document.getElementById('totalWins').textContent = stats.totalWins || 0;
    }
    
    updateRoomList(rooms) {
        const container = document.getElementById('roomList');
        
        if (rooms.length === 0) {
            container.innerHTML = `
                <div class="empty-state amharic-text">
                    ክፍሎች አልተገኙም። የጨዋታ ክፍል ይፍጠሩ!
                </div>
            `;
            return;
        }
        
        container.innerHTML = rooms.map(room => `
            <div class="room-item" onclick="game.joinRoom('${room.id}')">
                <div class="room-name">${room.name}</div>
                <div class="room-meta">
                    <span>👥 ${room.playerCount}/${room.maxPlayers}</span>
                    <span>🎮 ${this.getGameTypeName(room.gameType)}</span>
                    <span>💰 ${room.stake} ብር</span>
                </div>
            </div>
        `).join('');
    }
    
    updateRoomInfo(room) {
        document.getElementById('roomName').textContent = room.name;
        document.getElementById('roomPlayerCount').textContent = `${room.playerCount}/${room.maxPlayers}`;
        document.getElementById('roomStatus').textContent = this.getStatusName(room.status);
        document.getElementById('roomStatus').className = `status-${room.status}`;
        
        // Update controls
        document.getElementById('gameType').value = room.gameType;
        document.getElementById('roomStake').value = room.stake;
        
        const isOwner = room.owner === this.playerId;
        document.getElementById('startGameBtn').disabled = !isOwner || room.status !== 'waiting';
        document.getElementById('resetGameBtn').disabled = !isOwner;
    }
    
    updatePlayersList(players) {
        const container = document.getElementById('playersList');
        container.innerHTML = players.map(player => `
            <div class="player-item ${player.id === this.playerId ? 'me' : ''}">
                <div class="player-status status-${player.status || 'online'}"></div>
                <div class="player-avatar">${player.avatar}</div>
                <div class="player-info">
                    <div class="player-name">${player.name} ${player.isAdmin ? '👑' : ''}</div>
                    <div class="player-score">ድሎች: ${player.wins || 0}</div>
                </div>
            </div>
        `).join('');
    }
    
    updateCurrentNumber(number) {
        const element = document.getElementById('currentNumber');
        element.textContent = number;
        element.style.animation = 'none';
        setTimeout(() => {
            element.style.animation = 'pulse 2s infinite';
        }, 10);
    }
    
    addCalledNumber(number) {
        const container = document.getElementById('calledNumbers');
        const element = document.createElement('span');
        element.className = 'called-number';
        element.textContent = number;
        
        container.insertBefore(element, container.firstChild);
        
        // Keep only last 15 numbers
        while (container.children.length > 15) {
            container.removeChild(container.lastChild);
        }
    }
    
    renderPlayerBoard(board) {
        const container = document.getElementById('boardsContainer');
        const existingBoard = document.querySelector(`[data-player-id="${this.playerId}"]`);
        
        if (existingBoard) {
            existingBoard.remove();
        }
        
        const boardElement = this.createBoardElement(board, true);
        container.insertBefore(boardElement, container.firstChild);
    }
    
    updatePlayerBoard(board) {
        const container = document.getElementById('boardsContainer');
        const existingBoard = document.querySelector(`[data-player-id="${this.playerId}"]`);
        
        if (existingBoard) {
            existingBoard.remove();
        }
        
        const boardElement = this.createBoardElement(board, true);
        container.appendChild(boardElement);
    }
    
    updateOtherPlayerBoard(playerId, board) {
        const container = document.getElementById('boardsContainer');
        const existingBoard = document.querySelector(`[data-player-id="${playerId}"]`);
        
        if (existingBoard) {
            existingBoard.remove();
        }
        
        const boardElement = this.createBoardElement(board, false);
        container.appendChild(boardElement);
    }
    
    createBoardElement(board, isMe) {
        const element = document.createElement('div');
        element.className = `player-board ${isMe ? 'me' : ''}`;
        element.dataset.playerId = board.playerId;
        
        const gameType = this.currentRoom?.gameType || '75ball';
        const gridClass = `board-grid-${gameType.replace('ball', '').replace('pattern', 'pattern').replace('coverall', 'coverall')}`;
        
        element.innerHTML = `
            <div class="player-header">
                <div class="player-avatar">${board.avatar}</div>
                <div class="player-info">
                    <div class="player-name">${board.playerName} ${isMe ? '(እርስዎ)' : ''}</div>
                    <div class="player-score">ድሎች: ${board.wins || 0}</div>
                </div>
            </div>
            <div class="${gridClass}" id="board-grid-${board.playerId}">
                ${this.generateBoardCells(board.cells, gameType)}
            </div>
        `;
        
        if (isMe) {
            this.addBoardCellListeners(element, board.cells);
        }
        
        return element;
    }
    
    generateBoardCells(cells, gameType) {
        if (!cells || !Array.isArray(cells)) {
            return '<div class="empty-state">ቦርድ አልተፈጠረም</div>';
        }
        
        let html = '';
        cells.forEach((row, rowIndex) => {
            row.forEach((cell, colIndex) => {
                const isFree = cell.number === 0;
                let className = 'board-cell';
                if (isFree) className += ' free';
                if (cell.marked) className += ' marked';
                if (cell.winner) className += ' winner';
                
                const display = isFree ? '★' : cell.number;
                
                html += `
                    <div class="${className}" 
                         data-row="${rowIndex}" 
                         data-col="${colIndex}"
                         data-number="${cell.number}">
                        ${display}
                    </div>
                `;
            });
        });
        
        return html;
    }
    
    addBoardCellListeners(boardElement, cells) {
        const cellElements = boardElement.querySelectorAll('.board-cell:not(.free)');
        cellElements.forEach(cell => {
            cell.addEventListener('click', () => {
                const row = parseInt(cell.dataset.row);
                const col = parseInt(cell.dataset.col);
                const number = parseInt(cell.dataset.number);
                
                if (number && !cell.classList.contains('marked') && this.currentRoom?.status === 'playing') {
                    this.send({
                        type: 'mark_number',
                        roomId: this.currentRoom.id,
                        number: number
                    });
                }
            });
        });
    }
    
    addChatMessage(data) {
        const container = document.getElementById('chatMessages');
        const element = document.createElement('div');
        
        element.className = `chat-message ${data.type}`;
        element.innerHTML = `
            <div class="message-sender">
                ${data.avatar || ''} ${data.sender}
            </div>
            <div class="message-text">${data.message}</div>
        `;
        
        container.appendChild(element);
        container.scrollTop = container.scrollHeight;
        
        // Update count
        const count = container.children.length;
        document.getElementById('messageCount').textContent = count;
    }
    
    updateSystemStats(stats) {
        if (this.isAdmin) {
            document.getElementById('adminOnline').textContent = stats.onlinePlayers || 0;
            document.getElementById('adminRevenue').textContent = `${stats.totalRevenue || 0}`;
            document.getElementById('adminPayout').textContent = `${stats.totalPayout || 0}`;
            document.getElementById('adminBalance').textContent = `${stats.currentBalance || 0}`;
        }
    }
    
    updateBalance() {
        document.getElementById('currentBalance').textContent = `${this.balance} ብር`;
        document.getElementById('withdrawAmount').value = `${Math.floor(this.balance * 0.97)} ብር`;
    }
    
    // Helper Methods
    getGameTypeName(type) {
        const names = {
            '75ball': '75-ቢንጎ',
            '90ball': '90-ቢንጎ',
            '30ball': '30-ቢንጎ',
            '50ball': '50-ቢንጎ',
            'pattern': 'ንድፍ',
            'coverall': 'ሙሉ ቤት'
        };
        return names[type] || type;
    }
    
    getStatusName(status) {
        const names = {
            'waiting': 'መጠባበቅ',
            'playing': 'እየተጫወተ',
            'finished': 'ዝግ'
        };
        return names[status] || status;
    }
    
    showNotification(message, type = 'info') {
        const div = document.createElement('div');
        div.className = `notification notification-${type}`;
        div.textContent = message;
        div.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#ffd700'};
            color: ${type === 'error' || type === 'success' ? 'white' : '#0d47a1'};
            border-radius: 8px;
            font-weight: bold;
            z-index: 10000;
            animation: slideIn 0.3s;
        `;
        
        document.body.appendChild(div);
        
        setTimeout(() => {
            div.style.animation = 'slideOut 0.3s';
            setTimeout(() => div.remove(), 300);
        }, 3000);
    }
    
    playSound(type) {
        if (this.audio[type]) {
            this.audio[type].currentTime = 0;
            this.audio[type].play().catch(() => {});
        }
    }
    
    // Page Navigation
    showPage(pageNum) {
        document.querySelectorAll('.page-container').forEach(page => {
            page.classList.remove('active');
        });
        document.getElementById(`page${pageNum}`).classList.add('active');
    }
    
    showHelpTab(tabId) {
        document.querySelectorAll('.help-nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('.help-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        document.querySelector(`.help-nav-btn[onclick="game.showHelpTab('${tabId}')"]`).classList.add('active');
        document.getElementById(`help-${tabId}`).classList.add('active');
    }
    
    showAdminControls() {
        document.getElementById('adminLogin').style.display = 'none';
        document.getElementById('adminControls').style.display = 'block';
    }
    
    showWinnerNotification(data) {
        const modal = document.getElementById('winnerModal');
        const info = document.getElementById('winnerInfo');
        
        info.innerHTML = `
            <div class="winner-name">${data.playerName}</div>
            <div class="winner-avatar">${data.avatar}</div>
            <div class="winner-pattern">${data.pattern}</div>
            <div class="winner-amount">${data.winAmount.toLocaleString()} ብር</div>
        `;
        
        modal.classList.add('active');
    }
    
    hideWinnerModal() {
        document.getElementById('winnerModal').classList.remove('active');
    }
    
    showCreateRoomModal() {
        document.getElementById('createRoomModal').classList.add('active');
    }
    
    hideCreateRoomModal() {
        document.getElementById('createRoomModal').classList.remove('active');
    }
    
    // Game Actions
    updatePlayerInfo() {
        this.playerName = document.getElementById('playerName').value || "Guest";
        this.playerAvatar = document.getElementById('playerAvatar').value;
        
        this.send({
            type: 'update_player',
            name: this.playerName,
            avatar: this.playerAvatar
        });
        
        this.savePlayerData();
        this.showNotification('መረጃዎች ተስተካክለዋል', 'success');
    }
    
    createRoom() {
        this.showCreateRoomModal();
    }
    
    confirmCreateRoom() {
        const name = document.getElementById('newRoomName').value || `Room ${Date.now().toString().slice(-4)}`;
        const gameType = document.getElementById('newGameType').value;
        const stake = document.getElementById('newRoomStake').value;
        
        this.send({
            type: 'create_room',
            name: name,
            gameType: gameType,
            stake: parseInt(stake),
            maxPlayers: 90
        });
        
        this.hideCreateRoomModal();
    }
    
    joinRoom(roomId) {
        this.send({
            type: 'join_room',
            roomId: roomId
        });
    }
    
    joinRandomRoom() {
        this.send({
            type: 'join_random'
        });
    }
    
    leaveRoom() {
        if (this.currentRoom) {
            this.send({
                type: 'leave_room',
                roomId: this.currentRoom.id
            });
            this.currentRoom = null;
            this.currentBoard = null;
        }
        this.showPage(1);
    }
    
    startGame() {
        if (this.currentRoom) {
            this.send({
                type: 'start_game',
                roomId: this.currentRoom.id
            });
        }
    }
    
    resetGame() {
        if (this.currentRoom) {
            this.send({
                type: 'reset_game',
                roomId: this.currentRoom.id
            });
        }
    }
    
    updateGameType() {
        if (this.currentRoom && this.currentRoom.owner === this.playerId) {
            const gameType = document.getElementById('gameType').value;
            // Implementation for updating game type
        }
    }
    
    updateStake() {
        if (this.currentRoom && this.currentRoom.owner === this.playerId) {
            const stake = document.getElementById('roomStake').value;
            // Implementation for updating stake
        }
    }
    
    sendChatMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (message && this.currentRoom) {
            this.send({
                type: 'chat_message',
                roomId: this.currentRoom.id,
                message: message
            });
            input.value = '';
        }
    }
    
    adminLogin() {
        const password = document.getElementById('adminPassword').value;
        if (password) {
            this.send({
                type: 'admin_login',
                password: password
            });
        }
    }
    
    adminCommand(command) {
        if (this.isAdmin) {
            this.send({
                type: 'admin_command',
                command: command
            });
        }
    }
    
    adminBroadcast() {
        const message = prompt('ማስታወቂያ ይጻፉ:');
        if (message && this.isAdmin) {
            this.send({
                type: 'admin_command',
                command: 'broadcast',
                message: message
            });
        }
    }
    
    processPayment() {
        const amount = document.getElementById('paymentAmount').value;
        if (amount && parseInt(amount) >= 25) {
            this.send({
                type: 'payment',
                amount: parseInt(amount)
            });
        }
    }
    
    processWithdrawal() {
        const account = document.getElementById('accountNumber').value;
        if (account && this.balance >= 25) {
            this.send({
                type: 'withdraw',
                amount: Math.floor(this.balance * 0.97)
            });
        }
    }
}

// Initialize game
const game = new BingoGameClient();

// Global functions for HTML event handlers
window.showPage = (pageNum) => game.showPage(pageNum);
window.showHelpTab = (tabId) => game.showHelpTab(tabId);
window.updatePlayerInfo = () => game.updatePlayerInfo();
window.createRoom = () => game.createRoom();
window.confirmCreateRoom = () => game.confirmCreateRoom();
window.hideCreateRoomModal = () => game.hideCreateRoomModal();
window.joinRandomRoom = () => game.joinRandomRoom();
window.leaveRoom = () => game.leaveRoom();
window.startGame = () => game.startGame();
window.resetGame = () => game.resetGame();
window.updateGameType = () => game.updateGameType();
window.updateStake = () => game.updateStake();
window.sendChatMessage = () => game.sendChatMessage();
window.adminLogin = () => game.adminLogin();
window.adminCommand = (cmd) => game.adminCommand(cmd);
window.adminBroadcast = () => game.adminBroadcast();
window.processPayment = () => game.processPayment();
window.processWithdrawal = () => game.processWithdrawal();
window.hideWinnerModal = () => game.hideWinnerModal();

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .empty-state {
        text-align: center;
        padding: 40px 20px;
        color: rgba(255, 255, 255, 0.5);
        font-style: italic;
    }
`;
document.head.appendChild(style);

// Add event listener for F5 to refresh connection
document.addEventListener('keydown', (e) => {
    if (e.key === 'F5') {
        e.preventDefault();
        location.reload();
    }
});

// Prevent accidental refresh
window.addEventListener('beforeunload', (e) => {
    if (game.currentRoom) {
        e.preventDefault();
        e.returnValue = 'Are you sure you want to leave the game?';
    }
});