import * as algorithms from "./algorithms.js";


const canvasDiv = document.querySelector(".canvases");
const canvas = document.querySelector(".mainCanvas");

const startButton = document.querySelector(".startButton");
const regenerationButton = document.querySelector(".regenButton");
const noiseSwitch = document.querySelector(".noiseSwitch");


const mainSelect = document.querySelector(".mainSelect");
const canvasSize = document.querySelector(".sizeInput");
const cellSize = document.querySelector(".cellInput");


const selects = [];
selects.push(mainSelect);
const allCanvases = [];
allCanvases.push(canvas);

const scoreboard = document.querySelector(".scoreboard");
const scoreBody = scoreboard.querySelector("tbody");
const scoreHistory = [];     // every finished run, in order
const runInfo = [];          // runInfo[i] = { run, algo } for allCanvases[i]
let runCounter = 0;


const algorithmsList = ["A*", "Weighted A*", "Bidirectional A*", "JPS", 
                        "Theta*", "HPA*", "Greedy Best-First",
                        "Dijkstra", "BFS", "Flow Field",
                        "D* Lite", "A* (replan)"];
window.stopAlgorithm = false;


let canvasHeight = 500;
let canvasWidth = 500;


canvas.style.backgroundColor = "white";
canvas.width = canvasWidth;
canvas.height = canvasHeight;

let cell = 5;


let row = canvas.height / cell;
let column = canvas.width / cell;
let grid = [];

const start = {};
let hasStart = false;
const finish = {};
let hasFinish = false;

let isPerlin = false;

let smoothing = true;   // toggle with Shift+M


class Map {
    constructor(canvas, x, y, seed) {
        this.x = x;
        this.y = y;
        this.noiseSeed = seed;
        this.ctx = canvas.getContext("2d");
    }
    drawWhiteNoise() {
        if (this.noiseSeed < 0.9) {
            this.ctx.fillStyle = "white";
            this.value = 0;
            this.weight = 1;
        } else {
            this.ctx.fillStyle = "black";
            this.value = 1;
            this.weight = Infinity;
        }
        this.ctx.fillRect(this.x, this.y, cell, cell);
    }
    drawPerlinNoise() {
        this.ctx.fillRect(this.x, this.y, cell, cell);
    }
}

//generate a white noise on a canvas
function initWhiteNoise(canvas) {
    hasStart = false;
    hasFinish = false;

    canvasDiv.classList.remove("canvasesPerlin");
    canvas.classList.remove("canvasPerlin");
    grid = [];
    isPerlin = false;
    for (let i = 0; i < row; i++) {
        const currentRow = [];
        for (let j = 0; j < column; j++) {
            let obj = new Map(canvas, j * cell, i * cell, Math.random());
            obj.drawWhiteNoise();
            currentRow.push(obj);
        }
        grid.push(currentRow);
    }
}

const scale = 0.01;
function initPerlinNoise(canvas) {
    hasStart = false;
    hasFinish = false;
    
    canvasDiv.classList.add("canvasesPerlin");
    canvas.classList.add("canvasPerlin");
    grid = [];
    isPerlin = true;
    noise.seed(Math.random());
    for (let i = 0; i < row; i++) {
        const rows = [];
        for (let j = 0; j < column; j++) {
            const nx = (j / column) * 2 - 1;
            const ny = (i / row) * 2 - 1;
            const dist = Math.sqrt(nx * nx + ny * ny);   // 0 at center, ~1.4 at corners
            const value = fractal(scale * j, scale * i) - dist * 0.5 + 0.3;
            // const value = fractal(scale * j, scale * i);
            let obj = new Map(canvas, j * cell, i * cell, value);
            
            if (value < 0.0) {
                // deep water -> shallow water
                obj.ctx.fillStyle = lerpColor("#0a3d91", "#4fd8f0", band(value, -0.4, 0.0));
                obj.weight = Infinity;
            } else if (value < 0.07) {
                // wet sand -> dry sand
                obj.ctx.fillStyle = lerpColor("#E8C98F", "#F6DCBD", band(value, 0.0, 0.07));
                obj.weight = 3;
            } else if (value < 0.3) {
                // light grass -> dark grass
                obj.ctx.fillStyle = lerpColor("#7CFC00", "#2E8B2E", band(value, 0.07, 0.3));
                obj.weight = 1;
            } else {
                // forest -> mountain/rock
                obj.ctx.fillStyle = lerpColor("#05472A", "#8a8a8a", band(value, 0.3, 0.6));
                obj.weight = 10;
            }
            obj.drawPerlinNoise();
            rows.push(obj);
        }
        grid.push(rows);
    }
}

function fractal(x, y) {
    let value = 0, amp = 1, freq = 1, total = 0;
    for (let o = 0; o < 6; o++) {
        value += noise.perlin2(x * freq, y * freq) * amp;
        total += amp;
        amp *= 0.5;
        freq *= 2;
    }
    return value / total;
}

function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(c1, c2, t) {
    const a = hexToRgb(c1), b = hexToRgb(c2);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r}, ${g}, ${bl})`;
}

// t = how far value is between lo and hi, clamped to 0..1
function band(value, lo, hi) {
    return Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
}

//for copying the original canvas into newly created canvases
function initCopy(canvas, grid) {
    if (!isPerlin) {
        let ctx = canvas.getContext("2d");
        for (let i = 0; i < row; i++) {
            for (let j = 0; j < column; j++) {
                let obj = grid[i][j];
                if (obj.weight === 1) {
                    ctx.fillStyle = "white";
                } else if (obj.weight === 3) {
                    ctx.fillStyle = "#ffb35c";
                } else {
                    ctx.fillStyle = "black";
                }
                ctx.fillRect(j * cell, i * cell, cell, cell);
            }
        }
    } 
    console.log(row);
    console.log(column);
}

function handleStartButton() {
    const shared = {};   // lets D* Lite and A* (replan) hide the same rockslides
    console.log(start);
    console.log(finish);
    
    window.stopAlgorithm = false;

    runCounter++;
    for (let i = 0; i < selects.length; i++) {
        runInfo[i] = { run: runCounter, algo: selects[i].value };
    }

    clearCanvas(canvas);
    for (let i = 0; i < selects.length; i++) {
        clearCanvas(allCanvases[i]);
    }

    for (let i = 0; i < selects.length; i++) {
        switch (selects[i].value) {
            case "A*":
                if (hasStart === true && hasFinish === false) {
                    algorithms.A_star(allCanvases[i], grid, drawCell, 1, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.A_star(allCanvases[i], grid, drawCell, 1, start, finish);
                } else {
                    algorithms.A_star(allCanvases[i], grid, drawCell, 1);
                }
                
                break;

            case "Weighted A*":
                if (hasStart === true && hasFinish === false) {
                    algorithms.A_star(allCanvases[i], grid, drawCell, 3, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.A_star(allCanvases[i], grid, drawCell, 3, start, finish);
                } else {
                    algorithms.A_star(allCanvases[i], grid, drawCell, 3);
                }
                break;

            case "Bidirectional A*":
                if (hasStart === true && hasFinish === false) {
                    algorithms.bidirectionalAStar(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.bidirectionalAStar(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.bidirectionalAStar(allCanvases[i], grid, drawCell);
                }
                break;
            
            case "JPS":
                if (hasStart === true && hasFinish === false) {
                    algorithms.jumpPointSearch(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.jumpPointSearch(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.jumpPointSearch(allCanvases[i], grid, drawCell);
                }
                break;
            
            case "Theta*":
                if (hasStart === true && hasFinish === false) {
                    algorithms.thetaStar(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.thetaStar(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.thetaStar(allCanvases[i], grid, drawCell);
                }
                break;

            case "HPA*":
                if (hasStart === true && hasFinish === false) {
                    algorithms.hpaStar(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.hpaStar(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.hpaStar(allCanvases[i], grid, drawCell);
                }
                break;

            case "Greedy Best-First":
                if (hasStart === true && hasFinish === false) {
                    algorithms.greedyBestFirst(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.greedyBestFirst(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.greedyBestFirst(allCanvases[i], grid, drawCell);
                }
                break;
            
            case "BFS":
                if (hasStart === true && hasFinish === false) {
                    algorithms.bfs(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.bfs(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.bfs(allCanvases[i], grid, drawCell);
                }
                break;

            case "Dijkstra":
                if (hasStart === true && hasFinish === false) {
                    algorithms.dijkstra(allCanvases[i], grid, drawCell, start);
                } else if (hasStart === true && hasFinish === true) {
                    algorithms.dijkstra(allCanvases[i], grid, drawCell, start, finish);
                } else {
                    algorithms.dijkstra(allCanvases[i], grid, drawCell);
                }
                break;

           case "D* Lite": {
                const s = hasStart ? { ...start } : undefined;
                const f = (hasStart && hasFinish) ? { ...finish } : undefined;
                algorithms.dStarLite(allCanvases[i], grid, drawCell, s, f, {
                    sensor: 5,
                    hideWalls: !isPerlin,
                    rockslides: isPerlin ? 3 : 0,
                    shared
                });
                break;
            }

            case "A* (replan)": {
                const s = hasStart ? { ...start } : undefined;
                const f = (hasStart && hasFinish) ? { ...finish } : undefined;
                algorithms.aStarReplan(allCanvases[i], grid, drawCell, s, f, {
                    sensor: 5,
                    hideWalls: !isPerlin,
                    rockslides: isPerlin ? 3 : 0,
                    shared
                });
                break;
            }

            case "Flow Field": {
                const s = hasStart ? { ...start } : null;
                const f = hasFinish ? { ...finish } : undefined;
                algorithms.flowField(allCanvases[i], grid, drawCell, s, f, { units: 40 });
                break;
            }
        }
    }
    // hasStart = false;
    // hasFinish = false;
}

//to change the color of canvas' cells
function drawCell(canvas, row, col, color, drawLineDimension = cell) {
    const cellObject = grid[row][col];
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = color;

    // a path is only 1 cell wide, so give it a minimum width that survives shrinking
    let size = drawLineDimension, off = 0;
    if (color === "orange") {
        size = Math.max(drawLineDimension, 3);
        off = (size - drawLineDimension) / 2;   // keep it centered on the cell
    }
    ctx.fillRect(cellObject.x - off, cellObject.y - off, size, size);
}

//Clear canvas used in the start button
function clearCanvas(canvas) {
    initCopy(canvas, grid);
}

function handleRegenerateButton() {
    clearScoreboard();
    grid = [];
    window.stopAlgorithm = true;
    (isPerlin) ? initPerlinNoise(canvas) : initWhiteNoise(canvas);
    //to regenerate other whitenoise canvases
    if (allCanvases.length != 1) {
        for (let i = 1; i < allCanvases.length; i++) {
            initCopy(allCanvases[i], grid);
        }
    }

    hasStart = false;
    hasFinish = false;
}

function handleResetButton() {
    // hasStart = false;
    // hasFinish = false;

    if (!isPerlin) {
        for (let i = 0; i < grid.length; i++) {
            for (let j = 0; j < grid[0].length; j++) {
                grid[i][j].drawWhiteNoise();
            }
        }
    } else {
        for (let i = 0; i < grid.length; i++) {
            for (let j = 0; j < grid[0].length; j++) {
                const nx = (j / column) * 2 - 1;
                const ny = (i / row) * 2 - 1;
                const dist = Math.sqrt(nx * nx + ny * ny); // 0 at center, ~1.4 at corners
                const value = fractal(scale * j, scale * i) - dist * 0.5 + 0.3;

                if (value < 0.0) {
                    // deep water -> shallow water
                    grid[i][j].ctx.fillStyle = lerpColor("#0a3d91", "#4fd8f0", band(value, -0.4, 0.0));
                    grid[i][j].weight = Infinity;
                } else if (value < 0.07) {
                    // wet sand -> dry sand
                    grid[i][j].ctx.fillStyle = lerpColor("#E8C98F", "#F6DCBD", band(value, 0.0, 0.07));
                    grid[i][j].weight = 3;
                } else if (value < 0.3) {
                    // light grass -> dark grass
                    grid[i][j].ctx.fillStyle = lerpColor("#7CFC00", "#2E8B2E", band(value, 0.07, 0.3));
                    grid[i][j].weight = 1;
                } else {
                    // forest -> mountain/rock
                    grid[i][j].ctx.fillStyle = lerpColor("#05472A", "#8a8a8a", band(value, 0.3, 0.6));
                    grid[i][j].weight = 10;
                }
                grid[i][j].drawPerlinNoise();
            }
        }
    }
}

function renderScoreboard() {
    scoreBody.innerHTML = "";
    scoreHistory.forEach((r, idx) => {
        const tr = document.createElement("tr");
        if (idx === 0 || scoreHistory[idx - 1].run !== r.run) {
            tr.classList.add("runStart");      // separator line between runs
        }
        const time = typeof r.time === "number" ? r.time.toFixed(1) + " ms" : "-";
        [r.run, r.algo, r.explored, r.cost, r.length, time, r.status].forEach(val => {
            const td = document.createElement("td");
            td.textContent = val;
            tr.appendChild(td);
        });
        scoreBody.appendChild(tr);
    });
    // hidden until at least one run has finished
    scoreboard.classList.toggle("show", scoreHistory.length > 0);
}

function clearScoreboard() {
    scoreHistory.length = 0;
    runCounter = 0;
    renderScoreboard();
}

// cost of walking a straight line from a to b (Infinity if it hits a wall/water)
function lineCost(a, b) {
    let r = a.row, c = a.col;
    const dr = Math.abs(b.row - r), dc = Math.abs(b.col - c);
    const sr = r < b.row ? 1 : -1, sc = c < b.col ? 1 : -1;
    let err = dc - dr;
    let sum = 0, n = 0;

    while (r !== b.row || c !== b.col) {
        const pr = r, pc = c;
        const e2 = 2 * err;
        if (e2 > -dr) { err -= dr; c += sc; }
        if (e2 < dc)  { err += dc; r += sr; }

        if (grid[r][c].weight === Infinity) return Infinity;
        // don't squeeze diagonally between two blocked cells
        if (r !== pr && c !== pc &&
            (grid[pr][c].weight === Infinity || grid[r][pc].weight === Infinity)) {
            return Infinity;
        }
        sum += grid[r][c].weight;
        n++;
    }
    // average terrain cost times the real (straight) length
    return (sum / n) * Math.hypot(b.row - a.row, b.col - a.col);
}

function smoothPath(path) {
    if (path.length < 3) return path;

    // prefix[i] = cost of the original grid path from start to waypoint i
    const prefix = [0];
    for (let i = 1; i < path.length; i++) {
        prefix[i] = prefix[i - 1] + grid[path[i].row][path[i].col].weight;
    }

    const out = [path[0]];
    let anchor = 0;
    while (anchor < path.length - 1) {
        let best = anchor + 1;
        // farthest waypoint that is visible AND not more expensive than the original
        for (let j = path.length - 1; j > anchor + 1; j--) {
            if (lineCost(path[anchor], path[j]) <= prefix[j] - prefix[anchor]) {
                best = j;
                break;
            }
        }
        out.push(path[best]);
        anchor = best;
    }
    return out;
}

// the algorithms call this once their path is drawn
window.drawSmoothed = (canvas, path) => {
    if (!smoothing) return;
    const pts = smoothPath(path);
    const ctx = canvas.getContext("2d");

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, cell * 0.6);
    // ctx.strokeStyle = "#ffffff";
    ctx.strokeStyle = "red";
    ctx.beginPath();
    pts.forEach((p, i) => {
        const x = p.col * cell + cell / 2;
        const y = p.row * cell + cell / 2;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
};

// called by the algorithms when they finish
window.reportStats = (cv, stats) => {
    const i = allCanvases.indexOf(cv);
    const info = runInfo[i];
    if (i === -1 || !info) return;
    scoreHistory.push({ run: info.run, algo: info.algo, ...stats });
    renderScoreboard();
};

canvas.addEventListener("click", e => {
    if (hasStart === false && hasFinish === false) {
        hasStart = true;
        let canvasXposition = canvas.getBoundingClientRect().left;
        let canvasYposition = canvas.getBoundingClientRect().top;

        let mouseX = (e.x - canvasXposition) * (canvas.width / canvas.getBoundingClientRect().width);
        let mouseY = (e.y - canvasYposition) * (canvas.height / canvas.getBoundingClientRect().height);

        let row = Math.floor(mouseY / cell);
        let column = Math.floor(mouseX / cell)

        start.row = row;
        start.col = column;

        drawCell(canvas, row, column, "aqua", cell * 4);
        console.log(start);
    } else if (hasStart === true && hasFinish === false) {
        hasFinish = true;
        let canvasXposition = canvas.getBoundingClientRect().left;
        let canvasYposition = canvas.getBoundingClientRect().top;

        let mouseX = (e.x - canvasXposition) * (canvas.width / canvas.getBoundingClientRect().width);
        let mouseY = (e.y - canvasYposition) * (canvas.height / canvas.getBoundingClientRect().height);

        let row = Math.floor(mouseY / cell);
        let column = Math.floor(mouseX / cell)

        finish.row = row;
        finish.col = column;

        drawCell(canvas, row, column, "red", cell * 4);
        console.log(finish);
    } else if (hasStart === true && hasFinish === true) {
        hasStart = false;
    } else {
        hasFinish = false
    }

})

canvasSize.addEventListener("input", e => {
    clearScoreboard();
    const size = Number(canvasSize.value);
    canvas.height = size;
    canvas.width = size;
    canvasHeight = size;
    canvasWidth = size;
    row = canvas.height / cell;
    column = canvas.width / cell;
    (isPerlin) ? initPerlinNoise(canvas) : initWhiteNoise(canvas);
    console.log(row);
    console.log(column);

    //remove all the other canvases to reset upon changing the size
    while (allCanvases.length != 1) {
        canvasDiv.lastElementChild.remove();
        selects.pop();
        allCanvases.pop();
    }
})

cellSize.addEventListener("change", e => {
    clearScoreboard();
    const size = Number(cellSize.value);
    cell = size;
    row = canvas.height / cell;
    column = canvas.width / cell;
    (isPerlin) ? initPerlinNoise(canvas) : initWhiteNoise(canvas);

    while (allCanvases.length != 1) {
        canvasDiv.lastElementChild.remove();
        selects.pop();
        allCanvases.pop();
    }
})

canvasSize.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        canvasSize.blur();
    }
})

cellSize.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        canvasSize.blur();
    }
})

document.addEventListener("change", e => {
    if (e.target instanceof HTMLSelectElement) {
        e.target.blur();
    }
});

startButton.addEventListener("click", e => {
    handleStartButton();
});

regenerationButton.addEventListener("click", e => {
    handleRegenerateButton();
})

//to create another copy canvas using shift + "+" button shortcut
document.addEventListener("keydown", e => {
    if (!isPerlin) {
        if (e.shiftKey && e.key.toLowerCase() === "+") {
            let newCanvas = document.createElement("canvas");
            newCanvas.classList.add("canvas");

            let newDiv = document.createElement("div");
            newDiv.classList.add("containCanvas");

            newDiv.appendChild(newCanvas);
            canvasDiv.appendChild(newDiv);

            let newSelect = document.createElement("select");

            algorithmsList.forEach((val) => {
                let newOption = document.createElement("option");
                newOption.value = val;
                newOption.textContent = val;

                newSelect.appendChild(newOption);
            });

            newDiv.appendChild(newSelect);
            selects.push(newSelect);

            let canvasChildren = canvasDiv.children;

            if (canvasChildren.length === 1) {
                canvasChildren[0].style.gridColumn = "2";
            } else if (canvasChildren.length === 2) {
                canvasChildren[0].style.gridColumn = "2";
                canvasChildren[1].style.gridColumn = "3";
            } else if (canvasChildren.length === 3) {
                canvasChildren[0].style.gridColumn = "2";
                canvasChildren[1].style.gridColumn = "3";
                canvasChildren[2].style.gridColumn = "1";
                canvasChildren[2].style.gridRow = "1";
            }

            newCanvas.style.backgroundColor = "white";
            newCanvas.width = canvasWidth;
            newCanvas.height = canvasHeight;

            initCopy(newCanvas, grid);
            allCanvases.push(newCanvas);
        }
    }
});

document.addEventListener("keydown", e => {
    //shortcut for removing one of the canvases
    if (e.shiftKey && e.key.toLowerCase() === "_") {
        if (canvasDiv.children.length === 1) return
        canvasDiv.lastElementChild.remove();
        selects.pop();
        allCanvases.pop();
    }

    //shortcut for the start button
    if (e.shiftKey && e.key.toLowerCase() === "s") {
        handleStartButton();
    }

    //shortcut for the regenerate button
    if (e.shiftKey && e.key.toLowerCase() === "r") {
        handleRegenerateButton();
    }

    //shortcut to reset the map
    if (e.shiftKey && e.key.toLowerCase() === "t") {
        handleResetButton();
    }

    //shortcut to enable path smoothing
    if (e.shiftKey && e.key.toLowerCase() === "m") {
        smoothing = !smoothing;
        console.log(smoothing);
    }
})

noiseSwitch.addEventListener("change", e => {
    clearScoreboard();
    if (noiseSwitch.checked) {
        isPerlin = true;
        while (canvasDiv.children.length !== 1) {
            canvasDiv.lastElementChild.remove();
            selects.pop();
            allCanvases.pop();
        }
        initPerlinNoise(canvas);

    } else {
        isPerlin = false;
        initWhiteNoise(canvas);
    }
})

initWhiteNoise(canvas);

// initPerlinNoise(canvas);

// initPerlinNoise();

