// Game state
let board = Array(9).fill('');
let currentPlayer = 'X';
let gameOver = false;
let isPlayerTurn = true;
let treeDepth = 3;
let evaluationCount = 0;

// Initialize board
function initBoard() {
    const boardElement = document.getElementById('board');
    boardElement.innerHTML = '';
    
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'board-cell w-24 h-24 bg-gray-200 rounded-lg flex flex-col items-center justify-center text-4xl font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed relative';
        cell.dataset.index = i;
        cell.addEventListener('click', () => handleCellClick(i));
        
        // Add position number label
        const positionLabel = document.createElement('div');
        positionLabel.className = 'position-label text-xs text-gray-500 font-normal absolute top-1 left-1';
        positionLabel.textContent = i;
        cell.appendChild(positionLabel);
        
        boardElement.appendChild(cell);
    }
    
    updateBoard();
}

// Update board display
function updateBoard() {
    const cells = document.querySelectorAll('.board-cell');
    cells.forEach((cell, index) => {
        // Get the main content area (excluding position label)
        const existingContent = cell.querySelector('.cell-content');
        let contentDiv = existingContent;
        
        if (!contentDiv) {
            contentDiv = document.createElement('div');
            contentDiv.className = 'cell-content';
            // Insert after position label
            const positionLabel = cell.querySelector('.position-label');
            if (positionLabel) {
                cell.insertBefore(contentDiv, positionLabel.nextSibling);
            } else {
                cell.appendChild(contentDiv);
            }
        }
        
        contentDiv.textContent = board[index] || '';
        cell.classList.toggle('disabled', board[index] !== '' || gameOver || !isPlayerTurn);
        
        // Update colors
        if (board[index] === 'X') {
            contentDiv.classList.add('text-blue-600');
            contentDiv.classList.remove('text-red-600');
        } else if (board[index] === 'O') {
            contentDiv.classList.add('text-red-600');
            contentDiv.classList.remove('text-blue-600');
        } else {
            contentDiv.classList.remove('text-blue-600', 'text-red-600');
            // Show position number in center when empty
            contentDiv.textContent = index;
            contentDiv.classList.add('text-gray-400');
            contentDiv.style.fontSize = '1.5rem';
        }
    });
    
    updateGameStatus();
}

// Handle cell click
function handleCellClick(index) {
    if (board[index] !== '' || gameOver || !isPlayerTurn) return;
    
    board[index] = currentPlayer;
    isPlayerTurn = false;
    evaluationCount = 0;
    
    updateBoard();
    updateMovesTable();
    
    if (!gameOver) {
        // Show computer's move evaluations instead of automatically making move
        showComputerMoveEvaluations();
    }
}

// Show computer's move evaluations
function showComputerMoveEvaluations() {
    const computerMovesSection = document.getElementById('computer-moves-section');
    const computerMovesPlaceholder = document.getElementById('computer-moves-placeholder');
    const computerMovesList = document.getElementById('computer-moves-list');
    
    // Get available moves
    const availableMoves = getAvailableMoves(board);
    
    if (availableMoves.length === 0) {
        computerMovesSection.classList.add('hidden');
        computerMovesPlaceholder.classList.remove('hidden');
        return;
    }
    
    // Hide placeholder
    computerMovesPlaceholder.classList.add('hidden');
    
    // Evaluate all moves (computer is O, which is maximizing)
    // Use the EXACT same evaluation method as makeComputerMove
    // makeComputerMove calls minimax(board, 0, true) which:
    //   - Tries all O moves
    //   - For each move, places O and calls minimax(board, depth+1, false)
    //   - Returns the move with highest score
    // We need to simulate this exactly for each move
    const movesWithScores = availableMoves.map(move => {
        // Simulate what minimax does internally when isMaximizing=true:
        // 1. Place O at this position
        const testBoard = [...board];
        testBoard[move] = 'O';
        // 2. Evaluate from X's perspective at depth 1 (not 0!)
        //    This matches: minimax(board, depth + 1, false) where depth starts at 0
        const result = minimax(testBoard, 1, false, -Infinity, Infinity);
        // The score returned is from O's perspective: positive = good for O
        return { move, position: move, score: result.score };
    });
    
    // Sort by score (best moves first for computer)
    movesWithScores.sort((a, b) => b.score - a.score);
    
    // Clear previous list
    computerMovesList.innerHTML = '';
    
    // Display moves
    movesWithScores.forEach(({ move, position, score }, index) => {
        const moveItem = document.createElement('div');
        moveItem.className = 'flex items-center justify-between p-3 bg-white rounded border border-gray-200';
        
        const moveInfo = document.createElement('div');
        moveInfo.className = 'flex-1';
        
        const moveLabel = document.createElement('div');
        moveLabel.className = 'font-semibold text-gray-800';
        moveLabel.textContent = `Position ${move} (Row ${Math.floor(position / 3) + 1}, Col ${(position % 3) + 1})`;
        
        const scoreLabel = document.createElement('div');
        scoreLabel.className = 'text-xs text-gray-500 mt-1';
        scoreLabel.textContent = index === 0 ? '← Best Move' : '';
        
        moveInfo.appendChild(moveLabel);
        moveInfo.appendChild(scoreLabel);
        
        const scoreDiv = document.createElement('div');
        scoreDiv.className = 'text-lg font-bold ml-4 ' + 
            (score > 0 ? 'text-green-600' : score < 0 ? 'text-red-600' : 'text-gray-600');
        scoreDiv.textContent = score;
        
        if (index === 0) {
            moveItem.classList.add('border-2', 'border-green-500', 'bg-green-50');
        }
        
        moveItem.appendChild(moveInfo);
        moveItem.appendChild(scoreDiv);
        computerMovesList.appendChild(moveItem);
    });
    
    // Show the section
    computerMovesSection.classList.remove('hidden');
}

// Make computer move using minimax
function makeComputerMove() {
    if (gameOver) return;
    
    // Hide computer moves section and show placeholder
    const computerMovesSection = document.getElementById('computer-moves-section');
    const computerMovesPlaceholder = document.getElementById('computer-moves-placeholder');
    computerMovesSection.classList.add('hidden');
    computerMovesPlaceholder.classList.remove('hidden');
    
    currentPlayer = 'O';
    evaluationCount = 0;
    
    // Computer is O (maximizing), so use isMaximizing = true
    const bestMove = minimax(board, 0, true, -Infinity, Infinity);
    board[bestMove.index] = 'O';
    isPlayerTurn = true;
    currentPlayer = 'X';
    
    updateBoard();
    updateMovesTable();
}

// Minimax algorithm with alpha-beta pruning
function minimax(board, depth, isMaximizing, alpha, beta) {
    const winner = checkWinner(board);
    
    // Terminal states - always evaluate these regardless of depth
    if (winner === 'X') return { score: -10 + depth };
    if (winner === 'O') return { score: 10 - depth };
    if (isBoardFull(board)) return { score: 0 };
    
    // Only use heuristic evaluation if we haven't reached terminal state and depth limit
    // But prefer to go deeper to find terminal states
    if (depth >= treeDepth) {
        // Check if there are immediate threats that should be evaluated deeper
        const hasImmediateThreat = checkImmediateThreat(board);
        if (!hasImmediateThreat) {
            return { score: evaluateBoard(board) };
        }
        // If there's an immediate threat, continue evaluating (but limit to prevent infinite recursion)
        if (depth >= 20) {
            return { score: evaluateBoard(board) };
        }
    }
    
    evaluationCount++;
    
    if (isMaximizing) {
        let bestScore = -Infinity;
        let bestMove = null;
        
        for (let i = 0; i < 9; i++) {
            if (board[i] === '') {
                board[i] = 'O';
                const result = minimax(board, depth + 1, false, alpha, beta);
                board[i] = '';
                
                if (result.score > bestScore) {
                    bestScore = result.score;
                    bestMove = i;
                }
                
                alpha = Math.max(alpha, result.score);
                if (beta <= alpha) break; // Alpha-beta pruning
            }
        }
        
        return { score: bestScore, index: bestMove };
    } else {
        let bestScore = Infinity;
        let bestMove = null;
        
        for (let i = 0; i < 9; i++) {
            if (board[i] === '') {
                board[i] = 'X';
                const result = minimax(board, depth + 1, true, alpha, beta);
                board[i] = '';
                
                if (result.score < bestScore) {
                    bestScore = result.score;
                    bestMove = i;
                }
                
                beta = Math.min(beta, result.score);
                if (beta <= alpha) break; // Alpha-beta pruning
            }
        }
        
        return { score: bestScore, index: bestMove };
    }
}

// Evaluate board position (heuristic for non-terminal states)
function evaluateBoard(board) {
    let score = 0;
    
    // Check rows, columns, and diagonals
    const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
        [0, 4, 8], [2, 4, 6]             // diagonals
    ];
    
    for (const line of lines) {
        const [a, b, c] = line;
        const values = [board[a], board[b], board[c]];
        const xCount = values.filter(v => v === 'X').length;
        const oCount = values.filter(v => v === 'O').length;
        const emptyCount = values.filter(v => v === '').length;
        
        // Immediate threats and opportunities (2 in a row with 1 empty)
        if (emptyCount === 1) {
            if (xCount === 2 && oCount === 0) {
                // X has 2 in a row - urgent threat for O (must block)
                score -= 100; // Very high penalty
            } else if (oCount === 2 && xCount === 0) {
                // O has 2 in a row - great opportunity
                score += 100; // Very high bonus
            }
        }
        
        // Potential threats (1 in a row with 2 empty)
        if (emptyCount === 2) {
            if (xCount === 1 && oCount === 0) {
                // X has potential - slight threat
                score -= 1;
            } else if (oCount === 1 && xCount === 0) {
                // O has potential - slight bonus
                score += 1;
            }
        }
        
        // Old evaluation (less important now)
        if (xCount === 0 && oCount === 2 && emptyCount === 1) score -= 2;
        if (oCount === 0 && xCount === 2 && emptyCount === 1) score += 2;
    }
    
    return score;
}

// Check if there's an immediate threat (2 in a row with 1 empty)
function checkImmediateThreat(board) {
    const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
        [0, 4, 8], [2, 4, 6]             // diagonals
    ];
    
    for (const line of lines) {
        const [a, b, c] = line;
        const values = [board[a], board[b], board[c]];
        const xCount = values.filter(v => v === 'X').length;
        const oCount = values.filter(v => v === 'O').length;
        const emptyCount = values.filter(v => v === '').length;
        
        // Immediate threat: 2 in a row with 1 empty
        if (emptyCount === 1 && (xCount === 2 || oCount === 2)) {
            return true;
        }
    }
    
    return false;
}

// Check for winner
function checkWinner(board) {
    const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
        [0, 4, 8], [2, 4, 6]             // diagonals
    ];
    
    for (const line of lines) {
        const [a, b, c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }
    
    return null;
}

// Check if board is full
function isBoardFull(board) {
    return board.every(cell => cell !== '');
}

// Update game status
function updateGameStatus() {
    const statusElement = document.getElementById('game-status');
    const currentPlayerElement = document.getElementById('current-player');
    const gameInfoElement = document.getElementById('game-info');
    
    const winner = checkWinner(board);
    
    if (winner) {
        gameOver = true;
        statusElement.textContent = `Winner: ${winner === 'X' ? 'You!' : 'Computer!'}`;
        statusElement.className = 'text-lg font-semibold ' + (winner === 'X' ? 'text-green-600' : 'text-red-600');
        currentPlayerElement.textContent = 'Game Over';
        gameInfoElement.textContent = `Game finished! ${winner === 'X' ? 'You won!' : 'Computer won!'}`;
    } else if (isBoardFull(board)) {
        gameOver = true;
        statusElement.textContent = "It's a Draw!";
        statusElement.className = 'text-lg font-semibold text-yellow-600';
        currentPlayerElement.textContent = 'Game Over';
        gameInfoElement.textContent = 'The game ended in a draw.';
    } else {
        gameOver = false;
        statusElement.textContent = '';
        currentPlayerElement.textContent = isPlayerTurn ? 'X (You)' : 'O (Computer)';
        gameInfoElement.textContent = `Evaluations performed: ${evaluationCount}`;
    }
}

// Build tree structure for visualization
function buildTreeStructure(boardState, depth, isMaximizing, maxDepth) {
    if (depth >= maxDepth) {
        const score = evaluateBoard(boardState);
        return {
            board: [...boardState],
            score: score,
            depth: depth,
            isMaximizing: isMaximizing,
            children: []
        };
    }
    
    const winner = checkWinner(boardState);
    if (winner) {
        return {
            board: [...boardState],
            score: winner === 'X' ? -10 + depth : 10 - depth,
            depth: depth,
            isMaximizing: isMaximizing,
            children: [],
            isTerminal: true
        };
    }
    
    if (isBoardFull(boardState)) {
        return {
            board: [...boardState],
            score: 0,
            depth: depth,
            isMaximizing: isMaximizing,
            children: [],
            isTerminal: true
        };
    }
    
    const availableMoves = getAvailableMoves(boardState);
    const children = [];
    
    for (const move of availableMoves) {
        const newBoard = [...boardState];
        newBoard[move] = isMaximizing ? 'O' : 'X';
        const child = buildTreeStructure(newBoard, depth + 1, !isMaximizing, maxDepth);
        child.move = move;
        children.push(child);
    }
    
    // Calculate score based on children (minimax logic)
    let score;
    if (isMaximizing) {
        score = Math.max(...children.map(c => c.score));
    } else {
        score = Math.min(...children.map(c => c.score));
    }
    
    return {
        board: [...boardState],
        score: score,
        depth: depth,
        isMaximizing: isMaximizing,
        children: children,
        move: null
    };
}

// Visualize minimax game tree as actual tree structure
function visualizeMinimax() {
    const treeContainer = document.getElementById('tree-container');
    treeContainer.innerHTML = '';
    
    if (gameOver) {
        treeContainer.innerHTML = '<div class="text-center text-gray-500">Game Over</div>';
        return;
    }
    
    const availableMoves = getAvailableMoves(board);
    if (availableMoves.length === 0) {
        treeContainer.innerHTML = '<div class="text-center text-gray-500">No moves available</div>';
        return;
    }
    
    // Build tree structure
    const tree = buildTreeStructure(board, 0, !isPlayerTurn, treeDepth);
    
    // Render tree
    const treeElement = renderTreeNode(tree, true);
    treeContainer.appendChild(treeElement);
}

// Visualize minimax game tree for modal (expandable until terminal nodes)
function visualizeMinimaxModal() {
    const treeContainer = document.getElementById('tree-container');
    treeContainer.innerHTML = '';
    
    if (gameOver) {
        treeContainer.innerHTML = '<div class="text-center text-gray-500">Game Over</div>';
        return;
    }
    
    const availableMoves = getAvailableMoves(board);
    if (availableMoves.length === 0) {
        treeContainer.innerHTML = '<div class="text-center text-gray-500">No moves available</div>';
        return;
    }
    
    // Build tree structure with full depth for modal (until terminal nodes)
    const tree = buildTreeStructure(board, 0, !isPlayerTurn, 9); // Max depth 9 for full game tree
    
    // Create a wrapper to center the tree
    const treeWrapper = document.createElement('div');
    treeWrapper.style.display = 'flex';
    treeWrapper.style.flexDirection = 'column';
    treeWrapper.style.alignItems = 'center';
    treeWrapper.style.width = '100%';
    treeWrapper.style.minHeight = '100%';
    treeWrapper.style.padding = '20px';
    
    // Add level indicators
    const levelInfo = document.createElement('div');
    levelInfo.className = 'mb-4 text-center';
    levelInfo.innerHTML = `
        <div class="flex gap-4 justify-center items-center">
            <div class="flex items-center gap-2">
                <div class="w-4 h-4 rounded-full bg-blue-500"></div>
                <span class="text-sm font-semibold">Max Level (O)</span>
            </div>
            <div class="flex items-center gap-2">
                <div class="w-4 h-4 rounded-full bg-red-500"></div>
                <span class="text-sm font-semibold">Min Level (X)</span>
            </div>
        </div>
    `;
    treeWrapper.appendChild(levelInfo);
    
    // Render tree (only first level initially)
    const treeElement = renderTreeNodeModal(tree, true, 0, false);
    treeWrapper.appendChild(treeElement);
    treeContainer.appendChild(treeWrapper);
    
    // Draw edges after tree is rendered
    setTimeout(() => {
        drawModalEdges();
    }, 100);
}

// Draw edges for modal tree
function drawModalEdges() {
    const treeContainer = document.getElementById('tree-container');
    const allNodes = treeContainer.querySelectorAll('.tree-node-wrapper-modal');
    
    // Remove all existing SVGs first
    treeContainer.querySelectorAll('svg').forEach(svg => svg.remove());
    
    allNodes.forEach((nodeWrapper) => {
        const nodeContent = nodeWrapper.querySelector('.tree-node-content-modal');
        const childrenContainer = nodeWrapper.querySelector('.tree-children-modal');
        
        // Only draw edges if children are visible
        if (!nodeContent || !childrenContainer || childrenContainer.style.display === 'none') return;
        
        // Create SVG for this node
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.position = 'absolute';
        svg.style.top = '-60px';
        svg.style.left = '0';
        svg.style.width = '100%';
        svg.style.height = '60px';
        svg.style.pointerEvents = 'none';
        svg.style.overflow = 'visible';
        svg.style.zIndex = '1';
        
        // Get parent position
        const parentRect = nodeContent.getBoundingClientRect();
        const containerRect = childrenContainer.getBoundingClientRect();
        const parentX = parentRect.left + parentRect.width / 2 - containerRect.left;
        const parentY = 0; // Top of container
        
        // Get child positions and draw lines
        const childNodes = childrenContainer.querySelectorAll('.tree-node-wrapper-modal');
        childNodes.forEach((childWrapper) => {
            const childContent = childWrapper.querySelector('.tree-node-content-modal');
            if (childContent) {
                const childRect = childContent.getBoundingClientRect();
                const childX = childRect.left + childRect.width / 2 - containerRect.left;
                const childY = 60; // Bottom of SVG area
                
                // Draw line
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', parentX.toString());
                line.setAttribute('y1', parentY.toString());
                line.setAttribute('x2', childX.toString());
                line.setAttribute('y2', childY.toString());
                line.setAttribute('stroke', '#6b7280');
                line.setAttribute('stroke-width', '2');
                svg.appendChild(line);
            }
        });
        
        if (svg.children.length > 0) {
            childrenContainer.appendChild(svg);
        }
    });
}

// Show tree modal
function showTreeModal() {
    const treeModal = document.getElementById('tree-modal');
    visualizeMinimaxModal();
    treeModal.classList.remove('hidden');
    treeModal.classList.add('flex');
}

// Close tree modal
function closeTreeModal() {
    const treeModal = document.getElementById('tree-modal');
    treeModal.classList.add('hidden');
    treeModal.classList.remove('flex');
}

// Show help modal
function showHelpModal() {
    const helpModal = document.getElementById('help-modal');
    helpModal.classList.remove('hidden');
    helpModal.classList.add('flex');
}

// Close help modal
function closeHelpModal() {
    const helpModal = document.getElementById('help-modal');
    helpModal.classList.add('hidden');
    helpModal.classList.remove('flex');
}

// Render a tree node and its children for modal (expandable, shows only first level initially)
function renderTreeNodeModal(node, isRoot = false, depth = 0, expanded = false) {
    const nodeWrapper = document.createElement('div');
    nodeWrapper.className = 'tree-node-wrapper-modal';
    nodeWrapper.style.position = 'relative';
    nodeWrapper.dataset.nodeId = `node-${Math.random().toString(36).substr(2, 9)}`;
    nodeWrapper.dataset.expanded = expanded.toString();
    nodeWrapper.dataset.depth = depth.toString();
    
    // Create node content (circular)
    const nodeContent = document.createElement('div');
    nodeContent.className = 'tree-node-content-modal' + (isRoot ? ' root' : '');
    
    // Add level indicator (Max/Min)
    if (node.isMaximizing !== undefined) {
        const levelIndicator = document.createElement('div');
        levelIndicator.className = 'absolute -top-2 -right-2 w-3 h-3 rounded-full';
        levelIndicator.style.backgroundColor = node.isMaximizing ? '#3b82f6' : '#ef4444';
        levelIndicator.style.border = '2px solid white';
        levelIndicator.title = node.isMaximizing ? 'Max Level (O)' : 'Min Level (X)';
        nodeContent.appendChild(levelIndicator);
    }
    
    // Store node data for click handler
    nodeContent.dataset.nodeData = JSON.stringify({
        board: node.board,
        score: node.score,
        move: node.move,
        isMaximizing: node.isMaximizing,
        depth: node.depth
    });
    
    // Add click handler - expand/collapse or show board
    nodeContent.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isRoot && node.children && node.children.length > 0) {
            // Toggle expansion (no depth limit)
            toggleNodeExpansion(nodeWrapper, node, depth);
        } else {
            // Show board
            showNodeBoard(node);
        }
    });
    
    // Add double-click to show board
    nodeContent.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        showNodeBoard(node);
    });
    
    // Add score (main content in circle)
    const scoreDiv = document.createElement('div');
    scoreDiv.className = 'tree-node-score ' + 
        (node.score > 0 ? 'positive' : node.score < 0 ? 'negative' : 'neutral');
    scoreDiv.textContent = node.score;
    scoreDiv.style.fontSize = '0.7rem';
    scoreDiv.style.fontWeight = '700';
    nodeContent.appendChild(scoreDiv);
    
    // Add small move indicator if not root
    if (!isRoot && node.move !== null && node.move !== undefined) {
        const moveDiv = document.createElement('div');
        moveDiv.className = 'text-xs text-gray-400';
        moveDiv.textContent = node.move;
        moveDiv.style.fontSize = '0.45rem';
        moveDiv.style.marginTop = '1px';
        nodeContent.appendChild(moveDiv);
    }
    
    // Add expand indicator if node has children (no depth limit)
    if (!isRoot && node.children && node.children.length > 0) {
        const expandIndicator = document.createElement('div');
        expandIndicator.className = 'absolute -bottom-1 left-1/2 transform -translate-x-1/2 text-xs text-gray-400';
        expandIndicator.textContent = expanded ? '−' : '+';
        expandIndicator.style.fontSize = '0.6rem';
        expandIndicator.style.fontWeight = 'bold';
        nodeContent.appendChild(expandIndicator);
    }
    
    nodeWrapper.appendChild(nodeContent);
    
    // Render children only if expanded (no depth limit - can expand until terminal nodes)
    if (node.children && node.children.length > 0 && (isRoot || expanded)) {
        // Create children container
        const childrenContainer = document.createElement('div');
        childrenContainer.className = 'tree-children-modal';
        childrenContainer.style.position = 'relative';
        childrenContainer.style.display = expanded || isRoot ? 'flex' : 'none';
        childrenContainer.style.justifyContent = 'center';
        childrenContainer.style.alignItems = 'flex-start';
        childrenContainer.style.marginTop = '60px';
        childrenContainer.style.gap = '15px';
        childrenContainer.style.flexWrap = 'wrap';
        childrenContainer.style.minWidth = '100%';
        childrenContainer.dataset.childrenContainer = 'true';
        
        // Render children (not expanded initially)
        node.children.forEach((child) => {
            const childElement = renderTreeNodeModal(child, false, depth + 1, false);
            childrenContainer.appendChild(childElement);
        });
        
        nodeWrapper.appendChild(childrenContainer);
    }
    
    return nodeWrapper;
}

// Toggle node expansion (no depth limit - can expand until terminal nodes)
function toggleNodeExpansion(nodeWrapper, node, depth) {
    const isExpanded = nodeWrapper.dataset.expanded === 'true';
    const childrenContainer = nodeWrapper.querySelector('.tree-children-modal');
    
    if (isExpanded) {
        // Collapse - hide children
        if (childrenContainer) {
            childrenContainer.style.display = 'none';
        }
        nodeWrapper.dataset.expanded = 'false';
        // Update expand indicator
        const expandIndicator = nodeWrapper.querySelector('.tree-node-content-modal .absolute.-bottom-1');
        if (expandIndicator) {
            expandIndicator.textContent = '+';
        }
    } else {
        // Expand - show children (no depth limit)
        if (!childrenContainer && node.children && node.children.length > 0) {
            // Create children container if it doesn't exist
            const newChildrenContainer = document.createElement('div');
            newChildrenContainer.className = 'tree-children-modal';
            newChildrenContainer.style.position = 'relative';
            newChildrenContainer.style.display = 'flex';
            newChildrenContainer.style.justifyContent = 'center';
            newChildrenContainer.style.alignItems = 'flex-start';
            newChildrenContainer.style.marginTop = '60px';
            newChildrenContainer.style.gap = '15px';
            newChildrenContainer.style.flexWrap = 'wrap';
            newChildrenContainer.style.minWidth = '100%';
            
            // Render children (not expanded initially, can be expanded further)
            node.children.forEach((child) => {
                const childElement = renderTreeNodeModal(child, false, depth + 1, false);
                newChildrenContainer.appendChild(childElement);
            });
            
            nodeWrapper.appendChild(newChildrenContainer);
        } else if (childrenContainer) {
            childrenContainer.style.display = 'flex';
        }
        nodeWrapper.dataset.expanded = 'true';
        // Update expand indicator
        const expandIndicator = nodeWrapper.querySelector('.tree-node-content-modal .absolute.-bottom-1');
        if (expandIndicator) {
            expandIndicator.textContent = '−';
        }
    }
    
    // Redraw edges after expansion/collapse
    setTimeout(() => {
        drawModalEdges();
    }, 50);
}

// Render a tree node and its children (original for other uses)
function renderTreeNode(node, isRoot = false, depth = 0) {
    const nodeWrapper = document.createElement('div');
    nodeWrapper.className = 'tree-node-wrapper';
    
    // Create node content (circular)
    const nodeContent = document.createElement('div');
    nodeContent.className = 'tree-node-content' + (isRoot ? ' root' : '');
    
    // Store node data for click handler
    nodeContent.dataset.nodeData = JSON.stringify({
        board: node.board,
        score: node.score,
        move: node.move,
        isMaximizing: node.isMaximizing,
        depth: node.depth
    });
    
    // Add click handler to show board
    nodeContent.addEventListener('click', () => showNodeBoard(node));
    
    // Add score (main content in circle)
    const scoreDiv = document.createElement('div');
    scoreDiv.className = 'tree-node-score ' + 
        (node.score > 0 ? 'positive' : node.score < 0 ? 'negative' : 'neutral');
    scoreDiv.textContent = node.score;
    scoreDiv.style.fontSize = '0.75rem';
    scoreDiv.style.fontWeight = '700';
    nodeContent.appendChild(scoreDiv);
    
    // Add small move indicator if not root
    if (!isRoot && node.move !== null && node.move !== undefined) {
        const moveDiv = document.createElement('div');
        moveDiv.className = 'text-xs text-gray-400';
        moveDiv.textContent = node.move;
        moveDiv.style.fontSize = '0.5rem';
        moveDiv.style.marginTop = '2px';
        nodeContent.appendChild(moveDiv);
    }
    
    nodeWrapper.appendChild(nodeContent);
    
    // Render children if they exist
    if (node.children && node.children.length > 0) {
        // Create children container
        const childrenContainer = document.createElement('div');
        childrenContainer.className = 'tree-children';
        childrenContainer.style.position = 'relative';
        
        // Calculate child positions
        const childCount = node.children.length;
        const nodeWidth = 80;
        const spacing = 30;
        const totalWidth = childCount * nodeWidth + (childCount - 1) * spacing;
        
        // Create connector lines container
        const connectorContainer = document.createElement('div');
        connectorContainer.style.position = 'absolute';
        connectorContainer.style.top = '-20px';
        connectorContainer.style.left = '50%';
        connectorContainer.style.transform = 'translateX(-50%)';
        connectorContainer.style.width = `${totalWidth}px`;
        connectorContainer.style.height = '20px';
        connectorContainer.style.pointerEvents = 'none';
        
        // Draw vertical line from parent
        const verticalLine = document.createElement('div');
        verticalLine.className = 'tree-connector vertical';
        verticalLine.style.position = 'absolute';
        verticalLine.style.left = '50%';
        verticalLine.style.top = '0';
        verticalLine.style.width = '2px';
        verticalLine.style.height = '20px';
        verticalLine.style.background = '#6b7280';
        verticalLine.style.transform = 'translateX(-50%)';
        connectorContainer.appendChild(verticalLine);
        
        // Render children
        const childElements = [];
        node.children.forEach((child, index) => {
            const childElement = renderTreeNode(child, false, depth + 1);
            const offset = (index - (childCount - 1) / 2) * (nodeWidth + spacing);
            childElement.style.marginLeft = `${offset}px`;
            childElements.push(childElement);
            childrenContainer.appendChild(childElement);
        });
        
        // If multiple children, draw horizontal line and vertical lines to each
        if (childCount > 1) {
            // Draw horizontal line
            const horizontalLine = document.createElement('div');
            horizontalLine.className = 'tree-connector horizontal';
            horizontalLine.style.position = 'absolute';
            horizontalLine.style.left = '0';
            horizontalLine.style.top = '20px';
            horizontalLine.style.width = '100%';
            horizontalLine.style.height = '2px';
            horizontalLine.style.background = '#6b7280';
            connectorContainer.appendChild(horizontalLine);
            
            // Draw vertical lines to each child
            childElements.forEach((childEl, index) => {
                const childX = (index - (childCount - 1) / 2) * (nodeWidth + spacing);
                const childVerticalLine = document.createElement('div');
                childVerticalLine.className = 'tree-connector vertical';
                childVerticalLine.style.position = 'absolute';
                childVerticalLine.style.left = `${50 + (childX / (totalWidth / 2) * 50)}%`;
                childVerticalLine.style.top = '20px';
                childVerticalLine.style.width = '2px';
                childVerticalLine.style.height = '0px';
                childVerticalLine.style.background = '#6b7280';
                childVerticalLine.style.transform = 'translateX(-50%)';
                connectorContainer.appendChild(childVerticalLine);
            });
        }
        
        childrenContainer.appendChild(connectorContainer);
        nodeWrapper.appendChild(childrenContainer);
    }
    
    return nodeWrapper;
}

// Create board visualization
function createBoardVisualization(boardState) {
    const boardDiv = document.createElement('div');
    boardDiv.className = 'grid grid-cols-3 gap-1 w-32 mx-auto';
    
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'w-10 h-10 bg-gray-100 border border-gray-300 rounded flex flex-col items-center justify-center text-xs font-bold relative';
        
        // Add position number label
        const positionLabel = document.createElement('div');
        positionLabel.className = 'absolute top-0 left-0 text-xs text-gray-400 font-normal';
        positionLabel.style.fontSize = '0.5rem';
        positionLabel.style.padding = '1px';
        positionLabel.textContent = i;
        cell.appendChild(positionLabel);
        
        // Add content
        const content = document.createElement('div');
        content.className = 'text-sm';
        if (boardState[i]) {
            content.textContent = boardState[i];
            if (boardState[i] === 'X') {
                content.classList.add('text-blue-600');
            } else if (boardState[i] === 'O') {
                content.classList.add('text-red-600');
            }
        } else {
            content.textContent = '';
        }
        cell.appendChild(content);
        
        boardDiv.appendChild(cell);
    }
    
    return boardDiv;
}

// Get available moves
function getAvailableMoves(boardState) {
    return boardState.map((cell, index) => cell === '' ? index : null)
                   .filter(index => index !== null);
}

// Update moves table
function updateMovesTable() {
    const tbody = document.getElementById('moves-tbody');
    tbody.innerHTML = '';
    
    if (gameOver) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="4" class="px-6 py-4 text-center text-gray-500">Game Over</td>';
        tbody.appendChild(row);
        return;
    }
    
    const availableMoves = getAvailableMoves(board);
    
    if (availableMoves.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="4" class="px-6 py-4 text-center text-gray-500">No moves available</td>';
        tbody.appendChild(row);
        return;
    }
    
    const movesWithScores = availableMoves.map(move => {
        const testBoard = [...board];
        testBoard[move] = isPlayerTurn ? 'X' : 'O';
        const result = minimax(testBoard, 0, !isPlayerTurn, -Infinity, Infinity);
        return { move, position: move, score: result.score };
    });
    
    // Sort by score (best moves first for computer, worst for player)
    movesWithScores.sort((a, b) => isPlayerTurn ? a.score - b.score : b.score - a.score);
    
    movesWithScores.forEach(({ move, position, score }) => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';
        
        const moveCell = document.createElement('td');
        moveCell.className = 'px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900';
        moveCell.textContent = `Position ${move}`;
        
        const posCell = document.createElement('td');
        posCell.className = 'px-6 py-4 whitespace-nowrap text-sm text-gray-500';
        posCell.textContent = `Row ${Math.floor(position / 3) + 1}, Col ${(position % 3) + 1}`;
        
        const scoreCell = document.createElement('td');
        scoreCell.className = 'px-6 py-4 whitespace-nowrap text-sm font-bold ' + 
            (score > 0 ? 'text-green-600' : score < 0 ? 'text-red-600' : 'text-gray-600');
        scoreCell.textContent = score;
        
        const evalCell = document.createElement('td');
        evalCell.className = 'px-6 py-4 whitespace-nowrap text-sm text-gray-500';
        if (score > 5) evalCell.textContent = 'Excellent (Computer wins)';
        else if (score > 0) evalCell.textContent = 'Good (Computer advantage)';
        else if (score === 0) evalCell.textContent = 'Neutral (Draw)';
        else if (score > -5) evalCell.textContent = 'Fair (Player advantage)';
        else evalCell.textContent = 'Poor (Player wins)';
        
        row.appendChild(moveCell);
        row.appendChild(posCell);
        row.appendChild(scoreCell);
        row.appendChild(evalCell);
        tbody.appendChild(row);
    });
}

// Reset game
function resetGame() {
    board = Array(9).fill('');
    currentPlayer = 'X';
    gameOver = false;
    isPlayerTurn = true;
    evaluationCount = 0;
    
    // Hide computer moves section and show placeholder
    const computerMovesSection = document.getElementById('computer-moves-section');
    const computerMovesPlaceholder = document.getElementById('computer-moves-placeholder');
    computerMovesSection.classList.add('hidden');
    computerMovesPlaceholder.classList.remove('hidden');
    
    updateBoard();
    updateMovesTable();
}

// Depth slider handler
document.getElementById('depth-slider').addEventListener('input', (e) => {
    treeDepth = parseInt(e.target.value);
    document.getElementById('depth-display').textContent = treeDepth;
    if (!gameOver) {
        // Update computer move evaluations if they're visible
        const computerMovesSection = document.getElementById('computer-moves-section');
        if (!computerMovesSection.classList.contains('hidden')) {
            showComputerMoveEvaluations();
        }
        updateMovesTable();
    }
});

// Show node board in modal
function showNodeBoard(node) {
    const modal = document.getElementById('node-modal');
    const modalBoard = document.getElementById('modal-board');
    const modalInfo = document.getElementById('modal-info');
    
    // Clear previous board
    modalBoard.innerHTML = '';
    
    // Create board cells
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'w-20 h-20 bg-gray-200 rounded-lg flex flex-col items-center justify-center text-3xl font-bold border-2 border-gray-300 relative';
        
        // Add position number label
        const positionLabel = document.createElement('div');
        positionLabel.className = 'absolute top-1 left-1 text-xs text-gray-500 font-normal';
        positionLabel.textContent = i;
        cell.appendChild(positionLabel);
        
        // Add content
        const content = document.createElement('div');
        content.className = 'text-3xl';
        content.textContent = node.board[i] || '';
        
        if (node.board[i] === 'X') {
            content.classList.add('text-blue-600');
        } else if (node.board[i] === 'O') {
            content.classList.add('text-red-600');
        } else {
            // Show position number in center when empty
            content.textContent = i;
            content.classList.add('text-gray-400');
            content.style.fontSize = '1.5rem';
        }
        cell.appendChild(content);
        
        modalBoard.appendChild(cell);
    }
    
    // Set modal info
    let infoText = `Score: ${node.score} | `;
    infoText += node.isMaximizing ? 'O (Maximizing)' : 'X (Minimizing)';
    if (node.move !== null && node.move !== undefined) {
        infoText += ` | Move: Position ${node.move}`;
    }
    if (node.depth !== undefined) {
        infoText += ` | Depth: ${node.depth}`;
    }
    modalInfo.textContent = infoText;
    
    // Show modal
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

// Close modal
function closeModal() {
    const modal = document.getElementById('node-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Toggle tree section (now shows modal)
function toggleTreeSection() {
    showTreeModal();
}

// Reset button handler
document.getElementById('reset-btn').addEventListener('click', resetGame);

// Proceed with computer move button handler
document.getElementById('proceed-computer-move-btn').addEventListener('click', makeComputerMove);

// Modal close handlers
document.getElementById('close-modal').addEventListener('click', closeModal);
document.getElementById('node-modal').addEventListener('click', (e) => {
    if (e.target.id === 'node-modal') {
        closeModal();
    }
});

// Toggle button handler
document.getElementById('tree-toggle-btn').addEventListener('click', toggleTreeSection);

// Show tree button handler
document.getElementById('show-tree-btn').addEventListener('click', showTreeModal);

// Close tree modal handler
document.getElementById('close-tree-modal').addEventListener('click', closeTreeModal);

// Help modal handlers
document.getElementById('help-btn').addEventListener('click', showHelpModal);
document.getElementById('close-help-modal').addEventListener('click', closeHelpModal);
document.getElementById('close-help-modal-bottom').addEventListener('click', closeHelpModal);
document.getElementById('help-modal').addEventListener('click', (e) => {
    if (e.target.id === 'help-modal') {
        closeHelpModal();
    }
});

// Note: Modal depth is fixed at 2, so no slider handler needed

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    initBoard();
    updateMovesTable();
});
