const canvas = document.getElementById('chessBoard');
const ctx = canvas.getContext('2d');
const turnDiv = document.getElementById('turn');
const statusDiv = document.getElementById('status');
const restartBtn = document.getElementById('restartBtn');
const startBtn = document.getElementById('startBtn');
const welcomeScreen = document.getElementById('welcomeScreen');
const gameContainer = document.getElementById('gameContainer');

const BOARD_SIZE = 600;
const SQUARE_SIZE = BOARD_SIZE / 8;

let game = new Chess();
let selectedSquare = null;
let possibleMoves = [];
let lastMove = null;

const pieceSymbols = {
    'w': { 'k': '♔', 'q': '♕', 'r': '♖', 'b': '♗', 'n': '♘', 'p': '♙' },
    'b': { 'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟' }
};

const LIGHT_BROWN = '#f0d9b5';
const DARK_BROWN = '#b58863';
const HIGHLIGHT = 'rgba(255, 255, 0, 0.7)';
const SELECTED = 'rgba(0, 255, 0, 0.5)';
const LAST_MOVE = 'rgba(255, 0, 0, 0.5)';

function drawBoard() {
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    
    // رسم المربعات
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const color = (row + col) % 2 === 0 ? LIGHT_BROWN : DARK_BROWN;
            ctx.fillStyle = color;
            ctx.fillRect(col * SQUARE_SIZE, row * SQUARE_SIZE, SQUARE_SIZE, SQUARE_SIZE);
            
            const square = String.fromCharCode(97 + col) + (8 - row);
            const piece = game.get(square);
            
            if (piece) {
                drawPiece(piece, col * SQUARE_SIZE, row * SQUARE_SIZE);
            }
            
            // تمييز المربع المحدد
            if (selectedSquare === square) {
                ctx.strokeStyle = SELECTED;
                ctx.lineWidth = 3;
                ctx.strokeRect(col * SQUARE_SIZE, row * SQUARE_SIZE, SQUARE_SIZE, SQUARE_SIZE);
            }
            
            // تمييز الحركات الممكنة
            if (possibleMoves.includes(square)) {
                ctx.fillStyle = HIGHLIGHT;
                ctx.beginPath();
                ctx.arc(col * SQUARE_SIZE + SQUARE_SIZE / 2, row * SQUARE_SIZE + SQUARE_SIZE / 2, 10, 0, 2 * Math.PI);
                ctx.fill();
            }
            
            // تمييز آخر حركة
            if (lastMove && (square === lastMove.from || square === lastMove.to)) {
                ctx.strokeStyle = LAST_MOVE;
                ctx.lineWidth = 3;
                ctx.strokeRect(col * SQUARE_SIZE, row * SQUARE_SIZE, SQUARE_SIZE, SQUARE_SIZE);
            }
        }
    }
}

function drawPiece(piece, x, y) {
    const symbol = pieceSymbols[piece.color][piece.type];
    ctx.font = `${SQUARE_SIZE * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = piece.color === 'w' ? '#ffffff' : '#000000';
    
    // رسم ظل خفيف
    ctx.fillStyle = piece.color === 'w' ? '#cccccc' : '#333333';
    ctx.fillText(symbol, x + SQUARE_SIZE / 2 + 1, y + SQUARE_SIZE / 2 + 1);
    
    // رسم القطعة
    ctx.fillStyle = piece.color === 'w' ? '#ffffff' : '#000000';
    ctx.fillText(symbol, x + SQUARE_SIZE / 2, y + SQUARE_SIZE / 2);
}

function getSquareFromCoords(x, y) {
    const col = Math.floor(x / SQUARE_SIZE);
    const row = Math.floor(y / SQUARE_SIZE);
    return String.fromCharCode(97 + col) + (8 - row);
}

function evaluateBoard(board) {
    if (board.in_checkmate()) {
        return board.turn() === 'w' ? -1000 : 1000;
    } else if (board.in_stalemate() || board.in_draw()) {
        return 0;
    }
    
    const pieceValues = {
        'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0
    };
    
    let score = 0;
    const boardState = board.board();
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = boardState[row][col];
            if (piece) {
                const value = pieceValues[piece.type];
                if (piece.color === 'w') {
                    score += value;
                } else {
                    score -= value;
                }
            }
        }
    }
    
    return score;
}

function minimax(board, depth, alpha, beta, maximizing) {
    if (depth === 0 || board.game_over()) {
        return evaluateBoard(board);
    }
    
    const moves = board.moves();
    
    if (maximizing) {
        let maxEval = -Infinity;
        for (const move of moves) {
            board.move(move);
            const evaluation = minimax(board, depth - 1, alpha, beta, false);
            board.undo();
            maxEval = Math.max(maxEval, evaluation);
            alpha = Math.max(alpha, evaluation);
            if (beta <= alpha) {
                break;
            }
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (const move of moves) {
            board.move(move);
            const evaluation = minimax(board, depth - 1, alpha, beta, true);
            board.undo();
            minEval = Math.min(minEval, evaluation);
            beta = Math.min(beta, evaluation);
            if (beta <= alpha) {
                break;
            }
        }
        return minEval;
    }
}

function aiMove() {
    const moves = game.moves();
    let bestMove = null;
    let bestValue = -Infinity;
    
    for (const move of moves) {
        game.move(move);
        const value = minimax(game, 3, -Infinity, Infinity, false);
        game.undo();
        if (value > bestValue) {
            bestValue = value;
            bestMove = move;
        }
    }
    
    if (bestMove) {
        game.move(bestMove);
        lastMove = { from: bestMove.from, to: bestMove.to };
        updateUI();
    }
}

function updateUI() {
    turnDiv.textContent = game.turn() === 'w' ? 'دورك' : 'دور الذكاء الاصطناعي';
    
    if (game.in_checkmate()) {
        statusDiv.textContent = game.turn() === 'w' ? 'فزت!' : 'خسرت!';
    } else if (game.in_stalemate()) {
        statusDiv.textContent = 'تعادل!';
    } else if (game.in_draw()) {
        statusDiv.textContent = 'تعادل!';
    } else {
        statusDiv.textContent = '';
    }
    
    drawBoard();
}

canvas.addEventListener('click', (event) => {
    if (game.game_over()) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const square = getSquareFromCoords(x, y);
    
    if (selectedSquare === null) {
        const piece = game.get(square);
        if (piece && piece.color === game.turn()) {
            selectedSquare = square;
            possibleMoves = game.moves({ square: square, verbose: true }).map(move => move.to);
            drawBoard();
        }
    } else {
        const move = game.move({
            from: selectedSquare,
            to: square,
            promotion: 'q' // ترفيع تلقائي للملكة
        });
        
        if (move) {
            lastMove = { from: move.from, to: move.to };
            selectedSquare = null;
            possibleMoves = [];
            updateUI();
            
            // حركة AI بعد تأخير قصير
            setTimeout(() => {
                if (!game.game_over()) {
                    aiMove();
                }
            }, 500);
        } else {
            selectedSquare = null;
            possibleMoves = [];
            drawBoard();
        }
    }
});

restartBtn.addEventListener('click', () => {
    game = new Chess();
    selectedSquare = null;
    possibleMoves = [];
    lastMove = null;
    updateUI();
});

startBtn.addEventListener('click', () => {
    welcomeScreen.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    updateUI();
});

// بدء اللعبة
// updateUI(); // لا نحتاج إلى استدعاءه هنا لأن اللعبة مخفية