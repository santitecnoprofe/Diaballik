const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const endTurnBtn = document.getElementById("endTurnBtn");

const EMPTY = null;

let board = Array.from({ length: 7 }, () => Array(7).fill(EMPTY));

// Estado de partida
let currentPlayer = "white";
let actionsLeft = 3;
let movesUsed = 0;
let passUsed = false;

function initBoard() {
  // Fila 0 → negras
  for (let col = 0; col < 7; col++) {
    board[0][col] = { team: "black", hasBall: col === 3 };
  }

  // Fila 6 → blancas
  for (let col = 0; col < 7; col++) {
    board[6][col] = { team: "white", hasBall: col === 3 };
  }
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 7; col++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.dataset.row = row;
      cell.dataset.col = col;

      const piece = board[row][col];
      if (piece) {
        cell.classList.add(piece.team);
        if (piece.hasBall) cell.classList.add("ball");
      }

      cell.addEventListener("click", onCellClick);
      boardElement.appendChild(cell);
    }
  }

  updateStatus();
}

let selected = null;

function onCellClick(e) {
  const row = parseInt(e.target.dataset.row);
  const col = parseInt(e.target.dataset.col);
  const piece = board[row][col];

  clearHighlights();

  if (actionsLeft <= 0) {
    selected = null;
    renderBoard();
    return;
  }

  // ---------------------------------------------------------
  // 1. PRIORIDAD: si hay una pieza seleccionada con balón
  //    y pulsas una pieza aliada → INTENTAR PASE
  // ---------------------------------------------------------
  if (selected) {
    const from = board[selected.row][selected.col];

    if (from && from.hasBall && piece && piece.team === currentPlayer) {
      const passed = tryPass(selected.row, selected.col, row, col);
      if (passed) {
        selected = null;
        renderBoard();
        return;
      }
    }
  }

  // ---------------------------------------------------------
  // 2. CLIC EN UNA PIEZA
  // ---------------------------------------------------------
  if (piece) {
    if (piece.team === currentPlayer) {
      selected = { row, col };

      renderBoard();

      if (piece.hasBall && !passUsed) {
        highlightPasses(row, col);
      } else {
        highlightMoves(row, col);
      }

      return;
    }

    return;
  }

  // ---------------------------------------------------------
  // 3. CLIC EN UNA CASILLA VACÍA → SOLO movimiento
  // ---------------------------------------------------------
  if (selected) {
    const from = board[selected.row][selected.col];

    // Si tiene balón → NO se puede pasar a casilla vacía
    if (from && from.hasBall) {
      return;
    }

    // Intentar movimiento
    const moved = tryMove(selected.row, selected.col, row, col);
    if (moved) {
      actionsLeft--;
      movesUsed++;
      selected = null;

      if (checkWin()) return;
    }
  }

  renderBoard();
}

function highlightMoves(row, col) {
  const moves = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];

  moves.forEach(([r, c]) => {
    if (isInside(r, c) && board[r][c] === EMPTY) {
      const cell = document.querySelector(`[data-row="${r}"][data-col="${c}"]`);
      if (cell) cell.classList.add("highlight");
    }
  });
}

// SOLO ilumina piezas aliadas receptoras reales
function highlightPasses(row, col) {
  const directions = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1],
  ];

  directions.forEach(([dr, dc]) => {
    let r = row + dr;
    let c = col + dc;

    while (isInside(r, c)) {
      const piece = board[r][c];

      if (piece && piece.team !== currentPlayer) break;

      if (piece && piece.team === currentPlayer) {
        const cell = document.querySelector(`[data-row="${r}"][data-col="${c}"]`);
        if (cell) cell.classList.add("highlight");
        break;
      }

      r += dr;
      c += dc;
    }
  });
}

function clearHighlights() {
  document.querySelectorAll(".highlight").forEach(c => c.classList.remove("highlight"));
}

function tryMove(r1, c1, r2, c2) {
  if (!isInside(r2, c2)) return false;
  if (board[r2][c2] !== EMPTY) return false;

  const piece = board[r1][c1];
  if (!piece) return false;
  if (piece.hasBall) return false;

  const dr = Math.abs(r1 - r2);
  const dc = Math.abs(c1 - c2);

  if (dr + dc === 1) {
    board[r2][c2] = piece;
    board[r1][c1] = EMPTY;
    return true;
  }

  return false;
}

// Pase oficial: solo a pieza aliada
function tryPass(r1, c1, r2, c2) {
  if (passUsed || actionsLeft <= 0) return false;

  const from = board[r1][c1];
  const to = board[r2][c2];

  if (!from || !from.hasBall) return false;
  if (!to || to.team !== currentPlayer) return false;

  if (!isAligned(r1, c1, r2, c2)) return false;

  // Comprobar bloqueo
  const dr = Math.sign(r2 - r1);
  const dc = Math.sign(c2 - c1);

  let r = r1 + dr;
  let c = c1 + dc;

  while (r !== r2 || c !== c2) {
    const piece = board[r][c];
    if (piece && piece.team !== currentPlayer) return false;
    r += dr;
    c += dc;
  }

  // Pase válido
  from.hasBall = false;
  to.hasBall = true;

  passUsed = true;
  actionsLeft--;

  checkWin();
  return true;
}

function isAligned(r1, c1, r2, c2) {
  return (
    r1 === r2 ||
    c1 === c2 ||
    Math.abs(r1 - r2) === Math.abs(c1 - c2)
  );
}

function isInside(r, c) {
  return r >= 0 && r < 7 && c >= 0 && c < 7;
}

function updateStatus() {
  const jugador = currentPlayer === "white" ? "blancas" : "negras";
  statusElement.textContent = `Turno de: ${jugador} | Acciones restantes: ${actionsLeft}`;
}

function checkWin() {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const piece = board[r][c];
      if (piece && piece.hasBall) {

        if (piece.team === "white" && r === 0) {
          alert("¡Victoria de las blancas!");
          actionsLeft = 0;
          return true;
        }

        if (piece.team === "black" && r === 6) {
          alert("¡Victoria de las negras!");
          actionsLeft = 0;
          return true;
        }
      }
    }
  }
  return false;
}

function endTurn() {
  actionsLeft = 3;
  movesUsed = 0;
  passUsed = false;

  currentPlayer = currentPlayer === "white" ? "black" : "white";

  selected = null;
  clearHighlights();
  renderBoard();
}

endTurnBtn.addEventListener("click", endTurn);

initBoard();
renderBoard();
