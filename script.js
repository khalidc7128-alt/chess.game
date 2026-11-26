const boardElement = document.getElementById('chessboard');
const statusElement = document.getElementById('status');
const resetBtn = document.getElementById('reset-btn');

// Unicode symbols for chess pieces
const pieces = {
    'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟', // Black
    'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'  // White
};

// 8x8 2D Array representing the board (Uppercase = White, Lowercase = Black)
let board = [];
let currentTurn = 'white';
let selectedSquare = null; // Stores {row, col} of clicked piece
let validMoves = [];

// Initialize or Reset the Game
function initGame() {
    board = [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
    ];
    currentTurn = 'white';
    selectedSquare = null;
    validMoves = [];
    statusElement.textContent = "Turn: White";
    renderBoard();
}

// Draw the board on the HTML page
function renderBoard() {
    boardElement.innerHTML = '';

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('div');
            square.classList.add('square');
            
            // Determine square color
            const isLight = (row + col) % 2 === 0;
            square.classList.add(isLight ? 'light' : 'dark');

            // Highlight selected square
            if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
                square.classList.add('selected');
            }

            // Highlight valid moves
            if (validMoves.some(move => move.row === row && move.col === col)) {
                square.classList.add('valid-move');
            }

            // Place piece symbol if present
            const pieceCode = board[row][col];
            if (pieceCode) {
                square.textContent = pieces[pieceCode];
            }

            // Add click event
            square.addEventListener('click', () => handleSquareClick(row, col));
            boardElement.appendChild(square);
        }
    }
}

// Handle user clicks on any square
function handleSquareClick(row, col) {
    const clickedPiece = board[row][col];

    // If a piece is already selected, check if clicked square is a valid move
    if (selectedSquare) {
        const isMoveValid = validMoves.some(m => m.row === row && m.col === col);
        
        if (isMoveValid) {
            movePiece(selectedSquare.row, selectedSquare.col, row, col);
            return;
        }
    }

    // Select a new piece if it belongs to the current player
    if (clickedPiece && isCurrentPlayerPiece(clickedPiece)) {
        selectedSquare = { row, col };
        validMoves = getValidMoves(row, col, clickedPiece);
    } else {
        selectedSquare = null;
        validMoves = [];
    }

    renderBoard();
}

// Move piece and switch turns
function movePiece(fromRow, fromCol, toRow, toCol) {
    const targetPiece = board[toRow][toCol];
    
    // Check if King is captured (Win condition)
    if (targetPiece.toLowerCase() === 'k') {
        board[toRow][toCol] = board[fromRow][fromCol];
        board[fromRow][fromCol] = '';
        selectedSquare = null;
        validMoves = [];
        renderBoard();
        statusElement.textContent = `Game Over! ${currentTurn.toUpperCase()} Wins!`;
        boardElement.style.pointerEvents = 'none'; // Disable board
        return;
    }

    // Move the piece in the 2D array
    board[toRow][toCol] = board[fromRow][fromCol];
    board[fromRow][fromCol] = '';

    // Simple Pawn Promotion to Queen
    if (board[toRow][toCol] === 'P' && toRow === 0) board[toRow][toCol] = 'Q';
    if (board[toRow][toCol] === 'p' && toRow === 7) board[toRow][toCol] = 'q';

    // Switch turn
    currentTurn = currentTurn === 'white' ? 'black' : 'white';
    statusElement.textContent = `Turn: ${currentTurn.charAt(0).toUpperCase() + currentTurn.slice(1)}`;
    
    selectedSquare = null;
    validMoves = [];
    renderBoard();
}

// Helper: Check if piece belongs to active turn
function isCurrentPlayerPiece(piece) {
    if (currentTurn === 'white') return piece === piece.toUpperCase();
    return piece === piece.toLowerCase();
}

// Helper: Check if piece is an enemy
function isEnemy(piece) {
    if (!piece) return false;
    return !isCurrentPlayerPiece(piece);
}

// Calculate valid moves for each piece type
function getValidMoves(row, col, piece) {
    const moves = [];
    const type = piece.toLowerCase();

    // Helper for sliding pieces (Rook, Bishop, Queen)
    function addSlidingMoves(directions) {
        for (let [dRow, dCol] of directions) {
            let r = row + dRow;
            let c = col + dCol;
            while (r >= 0 && r < 8 && c >= 0 && c < 8) {
                if (!board[r][c]) {
                    moves.push({ row: r, col: c });
                } else {
                    if (isEnemy(board[r][c])) moves.push({ row: r, col: c });
                    break; // Stop if blocked by any piece
                }
                r += dRow;
                c += dCol;
            }
        }
    }

    if (type === 'p') { // Pawn
        const dir = piece === 'P' ? -1 : 1;
        const startRow = piece === 'P' ? 6 : 1;

        // Forward 1 step
        if (row + dir >= 0 && row + dir < 8 && !board[row + dir][col]) {
            moves.push({ row: row + dir, col });
            // Forward 2 steps from starting position
            if (row === startRow && !board[row + 2 * dir][col]) {
                moves.push({ row: row + 2 * dir, col });
            }
        }
        // Diagonal Captures
        for (let dCol of [-1, 1]) {
            if (col + dCol >= 0 && col + dCol < 8 && row + dir >= 0 && row + dir < 8) {
                if (isEnemy(board[row + dir][col + dCol])) {
                    moves.push({ row: row + dir, col: col + dCol });
                }
            }
        }
    } 
    else if (type === 'r') { // Rook
        addSlidingMoves([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    } 
    else if (type === 'b') { // Bishop
        addSlidingMoves([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    } 
    else if (type === 'q') { // Queen
        addSlidingMoves([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    } 
    else if (type === 'n') { // Knight
        const knightSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        for (let [dRow, dCol] of knightSteps) {
            let r = row + dRow, c = col + dCol;
            if (r >= 0 && r < 8 && c >= 0 && c < 8) {
                if (!board[r][c] || isEnemy(board[r][c])) moves.push({ row: r, col: c });
            }
        }
    } 
    else if (type === 'k') { // King
        const kingSteps = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        for (let [dRow, dCol] of kingSteps) {
            let r = row + dRow, c = col + dCol;
            if (r >= 0 && r < 8 && c >= 0 && c < 8) {
                if (!board[r][c] || isEnemy(board[r][c])) moves.push({ row: r, col: c });
            }
        }
    }

    return moves;
}

resetBtn.addEventListener('click', () => {
    boardElement.style.pointerEvents = 'auto';
    initGame();
});

// Start game on page load
initGame();