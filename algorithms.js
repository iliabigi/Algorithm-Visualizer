//creating delay for async functions inside algorithms.js
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

const speed1 = document.querySelector('[data-speed="1"]');
const speed2 = document.querySelector('[data-speed="2"]');
const speed5 = document.querySelector('[data-speed="5"]');
const speed15 = document.querySelector('[data-speed="15"]');
const speed50 = document.querySelector('[data-speed="50"]');
const speed200 = document.querySelector('[data-speed="200"]');

let batchSize = 5;

speed1.addEventListener("click", e => {
    batchSize = 1;
})

speed2.addEventListener("click", e => {
    batchSize = 2;
})

speed5.addEventListener("click", e => {
    batchSize = 5;
})

speed15.addEventListener("click", e => {
    batchSize = 15;
})

speed50.addEventListener("click", e => {
    batchSize = 50;
})

speed200.addEventListener("click", e => {
    batchSize = 200;
})

document.addEventListener("keydown", e => {
    if (e.key === "1") {
        batchSize = 1;
    }
    if (e.key === "2") {
        batchSize = 2;
    }
    if (e.key === "3") {
        batchSize = 5;
    } 
    if (e.key === "4") {
        batchSize = 15;
    }
    if (e.key === "5") {
        batchSize = 50;
    }
    if (e.key === "6") {
        batchSize = 200;
    }
})

//Binary min-heap
class MinHeap {
    constructor() {
        this.heap = [];
    }

    push(item) {
        const heap = this.heap;

        heap.push(item);

        let index = heap.length - 1;

        while (index > 0) {
            const parent = Math.floor((index - 1) / 2);

            if (heap[parent].distance <= heap[index].distance) {
                break;
            }

            [heap[parent], heap[index]] = [heap[index], heap[parent]];

            index = parent;
        }
    }

    pop() {
        const heap = this.heap;

        if (heap.length === 0) return null;

        const min = heap[0];
        const last = heap.pop();

        if (heap.length > 0) {
            heap[0] = last;

            let index = 0;

            while (true) {
                const left = 2 * index + 1;
                const right = 2 * index + 2;

                let smallest = index;

                if (
                    left < heap.length &&
                    heap[left].distance < heap[smallest].distance
                ) {
                    smallest = left;
                }

                if (
                    right < heap.length &&
                    heap[right].distance < heap[smallest].distance
                ) {
                    smallest = right;
                }

                if (smallest === index) break;

                [heap[index], heap[smallest]] =
                    [heap[smallest], heap[index]];

                index = smallest;
            }
        }

        return min;
    }

    get length() {
        return this.heap.length;
    }
}

async function bfs(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {
    const rows = grid.length;
    const cols = grid[0].length;

    const visited = Array.from(
        {length: rows},
        () => Array(cols).fill(false)
    );

    const parents = Array.from(
        {length: rows},
        () => Array(cols).fill(null)
    );

    const queue = [start];
    let head = 0;

    visited[start.row][start.col] = true;

    const directions = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    while (head < queue.length) {
        const current = queue[head++];

        drawCell(canvas, current.row, current.col, "#646fe6");

        // Check if we reached the finish
        if (current.row === finish.row && current.col === finish.col) {
            break;
        }

        for (const [dr, dc] of directions) {
            const newRow = current.row + dr;
            const newCol = current.col + dc;

            if (
                newRow < 0 ||
                newRow >= rows ||
                newCol < 0 ||
                newCol >= cols
            ) {
                continue;
            }

            const neighbor = grid[newRow][newCol];

            if (neighbor.weight === Infinity || visited[newRow][newCol]) {
                continue;
            }

            visited[newRow][newCol] = true;

            parents[newRow][newCol] = current;

            queue.push({
                row: newRow,
                col: newCol
            });
        }

        // Allow the browser to render every 2 explored cells
        if (head % batchSize === 0) {
            if (window.stopAlgorithm) return
            await nextFrame();
        }
    }

    if (!visited[finish.row][finish.col]) {
        window.reportStats?.(canvas, { explored: head, cost: "-", length: "-", status: "No path" });
        return null;
    }

    // Reconstruct path
    const path = [];

    let current = finish;

    while (current !== null) {
        path.push(current);
        current = parents[current.row][current.col];
    }

    path.reverse();

    // Draw final path
    for (const cell of path) {
        if (window.stopAlgorithm) return
        drawCell(canvas, cell.row, cell.col, "orange");
        await nextFrame();
    }

    window.drawSmoothed?.(canvas, path);

    const cost = path.slice(1).reduce((sum, c) => sum + grid[c.row][c.col].weight, 0);
    window.reportStats?.(canvas, { explored: head, cost, length: path.length, status: "Done" });

    return path;
}

async function dijkstra(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {
    const rows = grid.length;
    const cols = grid[0].length;

    if (!rows || !cols) return null;

    // Initialize distances
    const distances = Array.from(
        { length: rows },
        () => Array(cols).fill(Infinity)
    );

    // Store previous cells
    const parents = Array.from(
        { length: rows },
        () => Array(cols).fill(null)
    );

    const visited = Array.from(
        { length: rows },
        () => Array(cols).fill(false)
    );

    distances[start.row][start.col] = 0;

    // Priority queue
    const queue = new MinHeap();

    queue.push({
        ...start,
        distance: 0
    });

    const directions = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    let processed = 0;

    while (queue.length > 0) {

        // Get the cell with the smallest distance
        const current = queue.pop();

        const { row, col, distance } = current;

        // Skip outdated or already visited entries
        if (
            visited[row][col] ||
            distance !== distances[row][col]
        ) {
            continue;
        }

        visited[row][col] = true;

        // Visualize explored cell
        drawCell(canvas, row, col, "#646fe6");

        processed++;

        // Stop when we reach the finish
        if (
            row === finish.row &&
            col === finish.col
        ) {
            break;
        }

        // Explore neighbors
        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            // Check boundaries
            if (
                newRow < 0 ||
                newRow >= rows ||
                newCol < 0 ||
                newCol >= cols
            ) {
                continue;
            }

            const neighbor = grid[newRow][newCol];

            // Skip obstacles and visited cells
            if (
                neighbor.value === 1 ||
                visited[newRow][newCol]
            ) {
                continue;
            }

            // Calculate new distance
            const newDistance =
                distance + neighbor.weight;

            // Update if a cheaper path is found
            if (newDistance < distances[newRow][newCol]) {

                distances[newRow][newCol] = newDistance;

                parents[newRow][newCol] = { row, col };

                queue.push({
                    row: newRow,
                    col: newCol,
                    distance: newDistance
                });
            }
        }

        // Allow the browser to render periodically
        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return
            await nextFrame();
        }
    }

    // Check whether a path was found
   if (distances[finish.row][finish.col] === Infinity) {
        window.reportStats?.(canvas, { explored: processed, cost: "-", length: "-", status: "No path" });
        return null;
    }

    // Reconstruct shortest path
    const path = [];

    let current = finish;

    while (current !== null) {
        path.push(current);
        current = parents[current.row][current.col];
    }

    path.reverse();

    // Draw shortest path
    for (const cell of path) {
        if (window.stopAlgorithm) return
        drawCell(canvas, cell.row, cell.col, "orange");
        await nextFrame();
    }

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: processed,
        cost: distances[finish.row][finish.col],
        length: path.length,
        status: "Done"
    });

    console.log("Shortest path:", path);
    console.log("Total cost:", distances[finish.row][finish.col]);

    return path;
}

async function A_star(canvas, grid, drawCell, weight = 1, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {
    const rows = grid.length;
    const cols = grid[0].length;

    if (!rows || !cols) return null;

    // Manhattan distance heuristic (4-directional movement)
    // Admissible as long as the minimum cell weight is 1, which it is in your grid
    const heuristic = (row, col) =>
        Math.abs(row - finish.row) + Math.abs(col - finish.col);

    // gScore = cost of the cheapest known path from start to this cell
    const gScore = Array.from(
        { length: rows },
        () => Array(cols).fill(Infinity)
    );

    const parents = Array.from(
        { length: rows },
        () => Array(cols).fill(null)
    );

    const visited = Array.from(
        { length: rows },
        () => Array(cols).fill(false)
    );

    gScore[start.row][start.col] = 0;

    // Priority queue ordered by f = g + h
    // NOTE: your MinHeap must compare on the `distance` field.
    // Here, `distance` holds the f-score, and `g` is stored separately.
    const queue = new MinHeap();

    queue.push({
        ...start,
        g: 0,
        distance: heuristic(start.row, start.col) * weight
    });

    const directions = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    let processed = 0;

    while (queue.length > 0) {
        const current = queue.pop();
        const { row, col, g } = current;

        // Skip stale entries (a cheaper path to this cell was already found)
        if (visited[row][col] || g !== gScore[row][col]) {
            continue;
        }

        visited[row][col] = true;

        drawCell(canvas, row, col, "#646fe6");

        processed++;

        if (row === finish.row && col === finish.col) {
            break;
        }

        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (
                newRow < 0 ||
                newRow >= rows ||
                newCol < 0 ||
                newCol >= cols
            ) {
                continue;
            }

            const neighbor = grid[newRow][newCol];

            if (neighbor.value === 1 || visited[newRow][newCol]) {
                continue;
            }

            const tentativeG = g + neighbor.weight;

            if (tentativeG < gScore[newRow][newCol]) {
                gScore[newRow][newCol] = tentativeG;
                parents[newRow][newCol] = { row, col };

                const h = heuristic(newRow, newCol);

                queue.push({
                row: newRow,
                col: newCol,
                g: tentativeG,
                distance: tentativeG + h * weight   // weight is 1 in a standard A*
                });
            }
        }

        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return
            await nextFrame();
        }
    }

    if (gScore[finish.row][finish.col] === Infinity) {
        window.reportStats?.(canvas, { explored: processed, cost: "-", length: "-", status: "No path" });
        return null;
    }


    // Reconstruct path
    const path = [];
    let current = finish;

    while (current !== null) {
        path.push(current);
        current = parents[current.row][current.col];
    }

    path.reverse();

    // Draw final path
    for (const cell of path) {
        if (window.stopAlgorithm) return
        drawCell(canvas, cell.row, cell.col, "orange");
        await nextFrame();
    }

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: processed,
        cost: gScore[finish.row][finish.col],
        length: path.length,
        status: "Done"
    });

    console.log("Path length (cells):", path.length);
    console.log("Total cost:", gScore[finish.row][finish.col]);

    return path;
}

// ---------- D* Lite ----------

// heap ordered by a two-part key [k1, k2]
class KeyHeap {
    constructor() {
        this.heap = [];
    }

    static less(a, b) {
        return a.k1 < b.k1 || (a.k1 === b.k1 && a.k2 < b.k2);
    }

    push(item) {
        const heap = this.heap;
        heap.push(item);
        let i = heap.length - 1;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (!KeyHeap.less(heap[i], heap[p])) break;
            [heap[i], heap[p]] = [heap[p], heap[i]];
            i = p;
        }
    }

    peek() {
        return this.heap.length ? this.heap[0] : null;
    }

    pop() {
        const heap = this.heap;
        if (heap.length === 0) return null;
        const top = heap[0];
        const last = heap.pop();
        if (heap.length > 0) {
            heap[0] = last;
            let i = 0;
            while (true) {
                const l = 2 * i + 1;
                const r = 2 * i + 2;
                let s = i;
                if (l < heap.length && KeyHeap.less(heap[l], heap[s])) s = l;
                if (r < heap.length && KeyHeap.less(heap[r], heap[s])) s = r;
                if (s === i) break;
                [heap[i], heap[s]] = [heap[s], heap[i]];
                i = s;
            }
        }
        return top;
    }

    get length() {
        return this.heap.length;
    }
}

async function dStarLite(
    canvas, grid, drawCell,
    start = { row: 0, col: 0 },
    finish = { row: grid.length - 1, col: grid[0].length - 1 },
    options = {}
) {
    const {
        sensor = 5,          // how far the agent can see (in cells)
        hideWalls = true,    // white noise: walls start hidden
        rockslides = 0,      // perlin: hidden blocks placed on the planned route
        blockRadius = 2      // size of each rockslide (2 = 5x5 block)
    } = options;

    const rows = grid.length;
    const cols = grid[0].length;
    if (!rows || !cols) return null;

    const N = rows * cols;
    const R = Math.max(1, sensor);

    const rowOf = i => Math.floor(i / cols);
    const colOf = i => i % cols;
    const heuristic = (a, b) =>
        Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b));

    const goal = finish.row * cols + finish.col;
    let agent = start.row * cols + start.col;
    let last = agent;

    // known[i] = what the agent BELIEVES the cost of entering cell i is
    // hidden     = cells that are secretly blocked until the agent sees them
    const known = new Float64Array(N);
    const hidden = new Set();

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            const w = grid[r][c].weight;
            if (w === Infinity) {
                if (hideWalls) {
                    hidden.add(i);
                    known[i] = 1;                       // agent assumes it's free
                    drawCell(canvas, r, c, "white");    // fog: hide the wall
                } else {
                    known[i] = Infinity;                // visible obstacle (lake)
                }
            } else {
                known[i] = w;
            }
        }
    }

    const g = new Float64Array(N).fill(Infinity);
    const rhs = new Float64Array(N).fill(Infinity);
    const inQ = new Uint8Array(N);
    const ver = new Int32Array(N);
    const revealed = new Uint8Array(N);
    const walked = new Set();
    const heap = new KeyHeap();

    let km = 0;
    let expanded = 0;
    let replans = 0;
    let ticks = 0;
    let color = "#646fe6";

    const neighbors = i => {
        const r = rowOf(i), c = colOf(i), out = [];
        if (r > 0) out.push(i - cols);
        if (r < rows - 1) out.push(i + cols);
        if (c > 0) out.push(i - 1);
        if (c < cols - 1) out.push(i + 1);
        return out;
    };

    const keyOf = i => {
        const m = Math.min(g[i], rhs[i]);
        return [m + heuristic(agent, i) + km, m];
    };

    const enqueue = i => {
        const [k1, k2] = keyOf(i);
        inQ[i] = 1;
        heap.push({ i, k1, k2, v: ++ver[i] });
    };

    // skip heap entries that were superseded or removed
    const topValid = () => {
        while (heap.length > 0) {
            const e = heap.peek();
            if (inQ[e.i] && ver[e.i] === e.v) return e;
            heap.pop();
        }
        return null;
    };

    const updateVertex = i => {
        if (i !== goal) {
            let best = Infinity;
            for (const v of neighbors(i)) {
                best = Math.min(best, known[v] + g[v]);
            }
            rhs[i] = best;
        }
        inQ[i] = 0;
        if (g[i] !== rhs[i]) enqueue(i);
    };

    // look around the agent and reveal hidden obstacles
    const sense = () => {
        const changed = [];
        const ar = rowOf(agent), ac = colOf(agent);
        for (let dr = -R; dr <= R; dr++) {
            for (let dc = -R; dc <= R; dc++) {
                if (dr * dr + dc * dc > R * R) continue;
                const r = ar + dr, c = ac + dc;
                if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
                const i = r * cols + c;
                if (revealed[i] || !hidden.has(i)) continue;
                revealed[i] = 1;
                known[i] = Infinity;
                changed.push(i);
                drawCell(canvas, r, c, "black");
            }
        }
        return changed;
    };

    // returns true if the run should stop
    const tick = async () => {
        ticks++;
        if (ticks % batchSize === 0) {
            if (window.stopAlgorithm) return true;
            await nextFrame();
        }
        return false;
    };

    async function computeShortestPath() {
        while (true) {
            const top = topValid();
            if (!top) break;

            const [s1, s2] = keyOf(agent);
            const startInconsistent = rhs[agent] !== g[agent];
            const topBeforeStart = top.k1 < s1 || (top.k1 === s1 && top.k2 < s2);
            if (!startInconsistent && !topBeforeStart) break;

            heap.pop();
            const u = top.i;
            inQ[u] = 0;

            const [n1, n2] = keyOf(u);
            if (top.k1 < n1 || (top.k1 === n1 && top.k2 < n2)) {
                // key is outdated (the agent moved): put it back with the new key
                enqueue(u);
            } else if (g[u] > rhs[u]) {
                g[u] = rhs[u];
                expanded++;
                if (!walked.has(u) && known[u] !== Infinity) {
                    drawCell(canvas, rowOf(u), colOf(u), color);
                }
                for (const p of neighbors(u)) updateVertex(p);
            } else {
                g[u] = Infinity;
                expanded++;
                updateVertex(u);
                for (const p of neighbors(u)) updateVertex(p);
            }

            if (await tick()) return false;
        }
        return true;
    }

    // best neighbor to step to (cheapest known cost-to-goal)
    const bestNext = i => {
        let best = -1, bestVal = Infinity;
        for (const v of neighbors(i)) {
            if (known[v] === Infinity) continue;
            const val = known[v] + g[v];
            if (val < bestVal) {
                bestVal = val;
                best = v;
            }
        }
        return best;
    };

    // ---- initial plan (D* Lite searches backward: goal -> agent) ----
    sense();
    rhs[goal] = 0;
    enqueue(goal);
    if (!(await computeShortestPath())) return;

    // ---- perlin mode: hide rockslides on the route the agent just planned ----
    if (rockslides > 0 && g[agent] !== Infinity) {
        const route = [];
        let cur = agent;
        for (let s = 0; s < N && cur !== goal; s++) {
            const nxt = bestNext(cur);
            if (nxt === -1) break;
            route.push(nxt);
            cur = nxt;
        }
        const cells = options.shared?.rock ??
            pickRockslides(grid, route, goal, agent, R, rockslides, blockRadius);
        if (options.shared) options.shared.rock = cells;
        for (const i of cells) hidden.add(i);
    }

    // ---- walk, sense, repair ----
    const path = [{ row: rowOf(agent), col: colOf(agent) }];
    walked.add(agent);
    let cost = 0;

    while (agent !== goal) {
        const next = bestNext(agent);

        if (next === -1 || g[agent] === Infinity) {
            window.reportStats?.(canvas, {
                explored: expanded,
                cost: "-",
                length: "-",
                status: `No path (${replans} replans)`
            });
            return null;
        }

        agent = next;
        walked.add(agent);
        cost += grid[rowOf(agent)][colOf(agent)].weight;
        path.push({ row: rowOf(agent), col: colOf(agent) });
        drawCell(canvas, rowOf(agent), colOf(agent), "orange");

        const changed = sense();
        if (changed.length > 0) {
            replans++;
            km += heuristic(last, agent);
            last = agent;
            color = `hsl(${(replans * 67 + 200) % 360} 85% 60%)`;   // new color per replan

            for (const x of changed) {
                updateVertex(x);
                for (const p of neighbors(x)) updateVertex(p);
            }
            if (!(await computeShortestPath())) return;
        }

        if (await tick()) return;
    }

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: expanded,
        cost,
        length: path.length,
        status: `Done (${replans} replans)`
    });

    return path;
}

// ---------- shared helper: choose where the hidden rockslides go ----------
function pickRockslides(grid, route, goal, agent, R, count, radius) {
    const rows = grid.length, cols = grid[0].length;
    const out = [];
    const lo = R + 3;
    const hi = route.length - 3;
    if (hi <= lo) return out;

    for (let k = 1; k <= count; k++) {
        const center = route[Math.floor(lo + ((hi - lo) * k) / (count + 1))];
        const cr = Math.floor(center / cols), cc = center % cols;
        for (let dr = -radius; dr <= radius; dr++) {
            for (let dc = -radius; dc <= radius; dc++) {
                const r = cr + dr, c = cc + dc;
                if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
                const i = r * cols + c;
                if (i === goal || i === agent) continue;
                if (grid[r][c].weight === Infinity) continue;   // already water/wall
                out.push(i);
            }
        }
    }
    return out;
}

// ---------- A* (replan): plain A*, restarted from scratch when the route is blocked ----------
async function aStarReplan(
    canvas, grid, drawCell,
    start = { row: 0, col: 0 },
    finish = { row: grid.length - 1, col: grid[0].length - 1 },
    options = {}
) {
    const {
        sensor = 5,
        hideWalls = true,
        rockslides = 0,
        blockRadius = 2,
        shared = null
    } = options;

    const rows = grid.length;
    const cols = grid[0].length;
    if (!rows || !cols) return null;

    const N = rows * cols;
    const R = Math.max(1, sensor);
    const rowOf = i => Math.floor(i / cols);
    const colOf = i => i % cols;

    const goal = finish.row * cols + finish.col;
    let agent = start.row * cols + start.col;

    // known[i] = what the agent believes entering cell i costs (same setup as D* Lite)
    const known = new Float64Array(N);
    const hidden = new Set();

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            const w = grid[r][c].weight;
            if (w === Infinity) {
                if (hideWalls) {
                    hidden.add(i);
                    known[i] = 1;
                    drawCell(canvas, r, c, "white");
                } else {
                    known[i] = Infinity;
                }
            } else {
                known[i] = w;
            }
        }
    }

    const revealed = new Uint8Array(N);
    const walked = new Set();
    let expanded = 0;
    let replans = 0;
    let ticks = 0;
    let color = "#646fe6";

    const neighbors = i => {
        const r = rowOf(i), c = colOf(i), out = [];
        if (r > 0) out.push(i - cols);
        if (r < rows - 1) out.push(i + cols);
        if (c > 0) out.push(i - 1);
        if (c < cols - 1) out.push(i + 1);
        return out;
    };

    const tick = async () => {
        ticks++;
        if (ticks % batchSize === 0) {
            if (window.stopAlgorithm) return true;
            await nextFrame();
        }
        return false;
    };

    const sense = () => {
        const changed = [];
        const ar = rowOf(agent), ac = colOf(agent);
        for (let dr = -R; dr <= R; dr++) {
            for (let dc = -R; dc <= R; dc++) {
                if (dr * dr + dc * dc > R * R) continue;
                const r = ar + dr, c = ac + dc;
                if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
                const i = r * cols + c;
                if (revealed[i] || !hidden.has(i)) continue;
                revealed[i] = 1;
                known[i] = Infinity;
                changed.push(i);
                drawCell(canvas, r, c, "black");
            }
        }
        return changed;
    };

    // a full A* from the agent to the goal on the currently known map
    // returns: array of cell indices (without the agent) | null = no path | undefined = stopped
    async function plan() {
        const g = new Float64Array(N).fill(Infinity);
        const parent = new Int32Array(N).fill(-1);
        const closed = new Uint8Array(N);
        const h = i =>
            Math.abs(rowOf(i) - rowOf(goal)) + Math.abs(colOf(i) - colOf(goal));
        const heap = new MinHeap();

        g[agent] = 0;
        heap.push({ i: agent, g: 0, distance: h(agent) });

        while (heap.length > 0) {
            const { i, g: gi } = heap.pop();
            if (closed[i] || gi !== g[i]) continue;
            closed[i] = 1;
            expanded++;

            if (!walked.has(i)) drawCell(canvas, rowOf(i), colOf(i), color);
            if (i === goal) break;

            for (const v of neighbors(i)) {
                if (known[v] === Infinity || closed[v]) continue;
                const ng = gi + known[v];
                if (ng < g[v]) {
                    g[v] = ng;
                    parent[v] = i;
                    heap.push({ i: v, g: ng, distance: ng + h(v) });
                }
            }

            if (await tick()) return undefined;
        }

        if (g[goal] === Infinity) return null;

        const route = [];
        for (let cur = goal; cur !== agent; cur = parent[cur]) route.push(cur);
        route.reverse();
        return route;
    }

    const noPath = () => {
        window.reportStats?.(canvas, {
            explored: expanded,
            cost: "-",
            length: "-",
            status: `No path (${replans} replans)`
        });
        return null;
    };

    // ---- initial plan ----
    sense();
    let route = await plan();
    if (route === undefined) return;
    if (route === null) return noPath();

    // ---- perlin mode: hide rockslides (shared with D* Lite so both see the same ones) ----
    if (rockslides > 0) {
        const cells = shared?.rock ??
            pickRockslides(grid, route, goal, agent, R, rockslides, blockRadius);
        if (shared) shared.rock = cells;
        for (const i of cells) hidden.add(i);
    }

    // ---- walk, sense, replan only when the route is blocked ----
    const path = [{ row: rowOf(agent), col: colOf(agent) }];
    walked.add(agent);
    let cost = 0;
    let step = 0;

    while (agent !== goal) {
        agent = route[step++];
        walked.add(agent);
        cost += grid[rowOf(agent)][colOf(agent)].weight;
        path.push({ row: rowOf(agent), col: colOf(agent) });
        drawCell(canvas, rowOf(agent), colOf(agent), "orange");

        const changed = sense();
        const blocked = changed.length > 0 &&
            route.slice(step).some(i => known[i] === Infinity);

        if (blocked) {
            replans++;
            color = `hsl(${(replans * 67 + 200) % 360} 85% 60%)`;   // new color per replan
            route = await plan();                                    // from scratch
            if (route === undefined) return;
            if (route === null) return noPath();
            step = 0;
        }

        if (await tick()) return;
    }

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: expanded,
        cost,
        length: path.length,
        status: `Done (${replans} replans)`
    });

    return path;
}

export {
    bfs,
    dijkstra,
    A_star,
    dStarLite,
    aStarReplan
};