//creating delay for async functions inside algorithms.js
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

// stopwatch that only counts time the algorithm is actually computing
function makeTimer() {
    let total = 0;
    let t0 = performance.now();
    return {
        pause()  { total += performance.now() - t0; },
        resume() { t0 = performance.now(); },
        read()   { return total + (performance.now() - t0); }
    };
}

// wait for the next frame without counting the wait
async function waitFrame(timer) {
    timer.pause();
    await nextFrame();
    timer.resume();
}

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

    const timer = makeTimer();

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
            await waitFrame(timer);
        }
    }

    if (!visited[finish.row][finish.col]) {
        window.reportStats?.(canvas, { explored: head, cost: "-", length: "-", time: timer.read(), status: "No path" });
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

    const time = timer.read();

    // Draw final path
    for (const cell of path) {
        if (window.stopAlgorithm) return
        drawCell(canvas, cell.row, cell.col, "orange");
        await nextFrame();
    }

    window.drawSmoothed?.(canvas, path);

    const cost = path.slice(1).reduce((sum, c) => sum + grid[c.row][c.col].weight, 0);
    window.reportStats?.(canvas, { explored: head, cost, length: path.length, time, status: "Done" });

    return path;
}

async function dijkstra(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {

    const timer = makeTimer();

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
                neighbor.weight === Infinity ||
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
            await waitFrame(timer);
        }
    }

    // Check whether a path was found
   if (distances[finish.row][finish.col] === Infinity) {
        window.reportStats?.(canvas, { explored: processed, cost: "-", length: "-", time: timer.read(), status: "No path" });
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

    const time = timer.read();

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
        time,
        status: "Done"
    });

    console.log("Shortest path:", path);
    console.log("Total cost:", distances[finish.row][finish.col]);

    return path;
}

async function A_star(canvas, grid, drawCell, weight = 1, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {

    const timer = makeTimer();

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

            if (neighbor.weight === Infinity || visited[newRow][newCol]) {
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
            await waitFrame(timer);
        }
    }

    if (gScore[finish.row][finish.col] === Infinity) {
        window.reportStats?.(canvas, { explored: processed, cost: "-", length: "-", time: timer.read(), status: "No path" });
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

    const time = timer.read();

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
        time,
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

    const timer = makeTimer();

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
            await waitFrame(timer);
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
                time: timer.read(),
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

    const time = timer.read();

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: expanded,
        cost,
        length: path.length,
        time,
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

    const timer = makeTimer();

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
            await waitFrame(timer);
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
            time: timer.read(),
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

    const time = timer.read();
    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: expanded,
        cost,
        length: path.length,
        time,
        status: `Done (${replans} replans)`
    });

    return path;
}

// ---------- Flow field ----------
async function flowField(
    canvas, grid, drawCell,
    start = null,
    finish = { row: grid.length - 1, col: grid[0].length - 1 },
    options = {}
) {
    const timer = makeTimer();

    const { units = 40 } = options;

    const rows = grid.length;
    const cols = grid[0].length;
    if (!rows || !cols) return null;

    const N = rows * cols;
    const rowOf = i => Math.floor(i / cols);
    const colOf = i => i % cols;
    const weightOf = i => grid[rowOf(i)][colOf(i)].weight;
    const cellPx = cols > 1 ? grid[0][1].x - grid[0][0].x : 5;
    const goal = finish.row * cols + finish.col;

    const neighbors = i => {
        const r = rowOf(i), c = colOf(i), out = [];
        if (r > 0) out.push(i - cols);
        if (r < rows - 1) out.push(i + cols);
        if (c > 0) out.push(i - 1);
        if (c < cols - 1) out.push(i + 1);
        return out;
    };

    if (weightOf(goal) === Infinity) {
        window.reportStats?.(canvas, { explored: 0, cost: "-", length: "-", time: 0, status: "No path" });
        return null;
    }

    // ---- 1. integration field: Dijkstra from the goal, no early stop ----
    // integ[i] = cost of walking from cell i to the goal
    const integ = new Float64Array(N).fill(Infinity);
    const heap = new MinHeap();
    integ[goal] = 0;
    heap.push({ i: goal, distance: 0 });

    let expanded = 0;
    const order = [];                                  // cells in the order they were solved
    while (heap.length > 0) {
        const { i, distance } = heap.pop();
        if (distance !== integ[i]) continue;           // stale entry
        expanded++;
        order.push(i);

        for (const v of neighbors(i)) {
            if (weightOf(v) === Infinity) continue;    // water / wall
            const nd = distance + weightOf(i);
            if (nd < integ[v]) {
                integ[v] = nd;
                heap.push({ i: v, distance: nd });
            }
        }
    }

    // paint the wave: near the goal = blue, far from it = red
    const maxD = integ[order[order.length - 1]] || 1;
    for (let k = 0; k < order.length; k++) {
        const i = order[k];
        const t = integ[i] / maxD;
        drawCell(canvas, rowOf(i), colOf(i), `hsla(${240 * (1 - t)}, 85%, 55%, 0.5)`);
        if (k % (batchSize * 8) === 0) {
            if (window.stopAlgorithm) return;
            await waitFrame(timer);
        }
    }

    // ---- 2. flow field: each cell points at its cheapest neighbor ----
    const flow = new Int32Array(N).fill(-1);
    for (let i = 0; i < N; i++) {
        if (i === goal || integ[i] === Infinity) continue;
        let best = -1, bestVal = Infinity;
        for (const v of neighbors(i)) {
            if (weightOf(v) === Infinity || integ[v] === Infinity) continue;
            const val = integ[v] + weightOf(v);
            if (val < bestVal) { bestVal = val; best = v; }
        }
        flow[i] = best;
    }
    const time = timer.read();

    // ---- arrows (one every `gap` cells so they stay readable) ----
    // const ctx = canvas.getContext("2d");
    // const gap = Math.max(1, Math.ceil(14 / cellPx));
    // const len = gap * cellPx * 0.7;

    // const arrow = (cx, cy, angle, style, width) => {
    //     const x1 = cx - Math.cos(angle) * len / 2, y1 = cy - Math.sin(angle) * len / 2;
    //     const x2 = cx + Math.cos(angle) * len / 2, y2 = cy + Math.sin(angle) * len / 2;
    //     const head = len * 0.35;
    //     ctx.strokeStyle = style;
    //     ctx.lineWidth = width;
    //     ctx.beginPath();
    //     ctx.moveTo(x1, y1);
    //     ctx.lineTo(x2, y2);
    //     ctx.lineTo(x2 - Math.cos(angle - 0.5) * head, y2 - Math.sin(angle - 0.5) * head);
    //     ctx.moveTo(x2, y2);
    //     ctx.lineTo(x2 - Math.cos(angle + 0.5) * head, y2 - Math.sin(angle + 0.5) * head);
    //     ctx.stroke();
    // };

    // ctx.save();
    // ctx.lineCap = "round";
    // for (let r = Math.floor(gap / 2); r < rows; r += gap) {
    //     for (let c = Math.floor(gap / 2); c < cols; c += gap) {
    //         const i = r * cols + c;
    //         const j = flow[i];
    //         if (j === -1) continue;
    //         const angle = Math.atan2(rowOf(j) - r, colOf(j) - c);
    //         const cx = grid[r][c].x + cellPx / 2;
    //         const cy = grid[r][c].y + cellPx / 2;
    //         arrow(cx, cy, angle, "black", 3);     // outline
    //         arrow(cx, cy, angle, "white", 1.5);   // arrow
    //     }
    // }
    // ctx.restore();

    // ---- 3. units follow the arrows ----
    const reachable = [];
    for (let i = 0; i < N; i++) {
        if (i !== goal && integ[i] !== Infinity) reachable.push(i);
    }

    const crowd = [];
    for (let k = 0; k < units && reachable.length > 0; k++) {
        crowd.push({
            i: reachable[Math.floor(Math.random() * reachable.length)],
            // color: `hsl(${(k * 47) % 360} 90% 60%)`,
            color: "white",
            done: false
        });
    }

    // the clicked start is one more unit, drawn last so it stays on top
    const startIdx = start ? start.row * cols + start.col : -1;
    const hero = (startIdx !== -1 && integ[startIdx] !== Infinity && startIdx !== goal)
        ? { i: startIdx, color: "orange", done: false }
        : null;
    const path = hero ? [{ row: rowOf(startIdx), col: colOf(startIdx) }] : [];
    if (hero) crowd.push(hero);

    let remaining = crowd.length;
    while (remaining > 0) {
        for (let s = 0; s < batchSize && remaining > 0; s++) {
            for (const u of crowd) {
                if (u.done) continue;
                const j = flow[u.i];
                if (j === -1) { u.done = true; remaining--; continue; }
                u.i = j;
                drawCell(canvas, rowOf(j), colOf(j), u.color);
                if (u === hero) path.push({ row: rowOf(j), col: colOf(j) });
                if (j === goal) { u.done = true; remaining--; }
            }
        }
        if (window.stopAlgorithm) return;
        await nextFrame();
    }

    window.reportStats?.(canvas, {
        explored: expanded,
        cost: hero ? integ[startIdx] : "-",
        length: hero ? path.length : "-",
        time,
        status: `Done (${crowd.length} units)`
    });

    return hero ? path : null;
}

// =====================================================================
//  Greedy best-first, Bidirectional A*, JPS, Theta*, HPA*
// =====================================================================

const SQRT2 = Math.SQRT2;
const DIRS4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIRS8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];

// flat copy of the grid weights + a few helpers, so the new algorithms can use typed arrays
function gridInfo(grid) {
    const rows = grid.length;
    const cols = rows ? grid[0].length : 0;
    const N = rows * cols;
    const W = new Float64Array(N);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) W[r * cols + c] = grid[r][c].weight;
    }
    const free = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && W[r * cols + c] !== Infinity;
    const cellPx = cols > 1 ? grid[0][1].x - grid[0][0].x : 5;
    return { rows, cols, N, W, free, cellPx };
}

const reportNoPath = (canvas, explored, timer, status = "No path") =>
    window.reportStats?.(canvas, { explored, cost: "-", length: "-", time: timer.read(), status });

// parent chain -> cell indices, from `from` back to `stopAt` (both included), start-first
function chainOf(parent, from, stopAt) {
    const out = [];
    for (let cur = from; cur !== -1; cur = parent[cur]) {
        out.push(cur);
        if (cur === stopAt) break;
    }
    return out.reverse();
}

const toCells = (idxs, cols) => idxs.map(i => ({ row: Math.floor(i / cols), col: i % cols }));

// cost of walking a cell path: weight of every cell entered, diagonal steps count sqrt(2) times as much
function pathCost(W, cols, cells) {
    let sum = 0;
    for (let k = 1; k < cells.length; k++) {
        const a = cells[k - 1], b = cells[k];
        const w = W[b.row * cols + b.col];
        sum += (a.row !== b.row && a.col !== b.col) ? w * SQRT2 : w;
    }
    return Math.round(sum * 100) / 100;
}

// paint the final path orange, one cell per frame (same as the other algorithms)
async function paintPath(canvas, drawCell, path) {
    for (const cell of path) {
        if (window.stopAlgorithm) return false;
        drawCell(canvas, cell.row, cell.col, "orange");
        await nextFrame();
    }
    return true;
}

// a square dot centered on a cell, `cells` cells wide
function drawDot(canvas, grid, row, col, color, cells = 2) {
    const ctx = canvas.getContext("2d");
    const px = grid[0].length > 1 ? grid[0][1].x - grid[0][0].x : 5;
    const g = grid[row][col];
    const off = px * (cells - 1) / 2;
    ctx.fillStyle = color;
    ctx.fillRect(g.x - off, g.y - off, px * cells, px * cells);
}

// straight-line walk between two cells (Bresenham, same as lineCost in script.js).
// Returns the cost (average terrain weight * real length), or Infinity if it hits a
// wall or squeezes diagonally through a corner. Pass `out` to collect the cells entered.
function walkLine({ cols, W, free }, r0, c0, r1, c1, out = null) {
    let r = r0, c = c0;
    const dr = Math.abs(r1 - r0), dc = Math.abs(c1 - c0);
    const sr = r0 < r1 ? 1 : -1, sc = c0 < c1 ? 1 : -1;
    let err = dc - dr;
    let sum = 0, n = 0;

    while (r !== r1 || c !== c1) {
        const pr = r, pc = c;
        const e2 = 2 * err;
        if (e2 > -dr) { err -= dr; c += sc; }
        if (e2 < dc)  { err += dc; r += sr; }

        if (!free(r, c)) return Infinity;
        if (r !== pr && c !== pc && !(free(pr, c) && free(r, pc))) return Infinity;

        sum += W[r * cols + c];
        n++;
        if (out) out.push(r * cols + c);
    }
    return n === 0 ? 0 : (sum / n) * Math.hypot(r1 - r0, c1 - c0);
}

// ---------- Greedy best-first search ----------
// Only looks at h (distance to the goal), never at g. Fast and greedy, but NOT optimal.
async function greedyBestFirst(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {

    const timer = makeTimer();

    const { rows, cols, N, W } = gridInfo(grid);
    if (!rows || !cols) return null;

    const S = start.row * cols + start.col;
    const G = finish.row * cols + finish.col;

    if (W[S] === Infinity || W[G] === Infinity) {
        reportNoPath(canvas, 0, timer);
        return null;
    }

    const heuristic = i =>
        Math.abs(Math.floor(i / cols) - finish.row) + Math.abs((i % cols) - finish.col);

    const seen = new Uint8Array(N);                 // discovered (put in the queue)
    const parent = new Int32Array(N).fill(-1);

    const queue = new MinHeap();
    queue.push({ i: S, distance: heuristic(S) });
    seen[S] = 1;

    let processed = 0;

    while (queue.length > 0) {
        const { i } = queue.pop();
        const row = Math.floor(i / cols), col = i % cols;

        drawCell(canvas, row, col, "#646fe6");
        processed++;

        if (i === G) break;

        for (const [dr, dc] of DIRS4) {
            const nr = row + dr, nc = col + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

            const v = nr * cols + nc;
            if (W[v] === Infinity || seen[v]) continue;

            seen[v] = 1;
            parent[v] = i;
            queue.push({ i: v, distance: heuristic(v) });
        }

        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return;
            await waitFrame(timer);
        }
    }

    if (!seen[G]) {
        reportNoPath(canvas, processed, timer);
        return null;
    }

    const path = toCells(chainOf(parent, G, S), cols);
    const time = timer.read();

    if (!(await paintPath(canvas, drawCell, path))) return;

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: processed,
        cost: pathCost(W, cols, path),
        length: path.length,
        time,
        status: "Done"
    });

    return path;
}

// ---------- Bidirectional A* ----------
// One A* from the start and one from the goal (blue and teal), alternating until they meet.
// Stops when best_found <= max(smallest f in forward queue, smallest f in backward queue),
// which keeps the result optimal (same cost as A*) while exploring less.
async function bidirectionalAStar(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {

    const timer = makeTimer();

    const { rows, cols, N, W } = gridInfo(grid);
    if (!rows || !cols) return null;

    const S = start.row * cols + start.col;
    const G = finish.row * cols + finish.col;

    if (W[S] === Infinity || W[G] === Infinity) {
        reportNoPath(canvas, 0, timer);
        return null;
    }

    const manhattan = (i, tr, tc) =>
        Math.abs(Math.floor(i / cols) - tr) + Math.abs((i % cols) - tc);
    const hF = i => manhattan(i, finish.row, finish.col);   // forward heads for the goal
    const hB = i => manhattan(i, start.row, start.col);     // backward heads for the start

    // forward:  gF[i] = cheapest known cost start -> i
    // backward: gB[i] = cheapest known cost i -> goal   (the move v -> u pays W[u])
    const gF = new Float64Array(N).fill(Infinity);
    const gB = new Float64Array(N).fill(Infinity);
    const parF = new Int32Array(N).fill(-1);
    const parB = new Int32Array(N).fill(-1);
    const closedF = new Uint8Array(N);
    const closedB = new Uint8Array(N);
    const openF = new MinHeap();
    const openB = new MinHeap();

    gF[S] = 0;
    gB[G] = 0;
    openF.push({ i: S, g: 0, distance: hF(S) });
    openB.push({ i: G, g: 0, distance: hB(G) });

    let mu = Infinity;      // best complete path found so far
    let meet = -1;          // the cell where the two searches touched

    if (S === G) { mu = 0; meet = S; }

    // drop stale entries from the top of a heap, return the smallest f (or Infinity)
    const topF = (heap, g, closed) => {
        while (heap.length > 0) {
            const t = heap.heap[0];
            if (closed[t.i] || t.g !== g[t.i]) heap.pop();
            else return t.distance;
        }
        return Infinity;
    };

    const FWD = "#646fe6", BWD = "#2bb5a0";
    let processed = 0;

    while (true) {
        const fF = topF(openF, gF, closedF);
        const fB = topF(openB, gB, closedB);

        if (mu <= Math.max(fF, fB)) break;      // also covers "one side ran out of cells"

        const forward = openF.length <= openB.length;
        const open = forward ? openF : openB;
        const gSelf = forward ? gF : gB;
        const gOther = forward ? gB : gF;
        const parSelf = forward ? parF : parB;
        const closedSelf = forward ? closedF : closedB;
        const h = forward ? hF : hB;

        const { i, g: gi } = open.pop();
        const row = Math.floor(i / cols), col = i % cols;

        closedSelf[i] = 1;
        processed++;
        drawCell(canvas, row, col, forward ? FWD : BWD);

        if (gOther[i] !== Infinity && gi + gOther[i] < mu) {
            mu = gi + gOther[i];
            meet = i;
        }

        for (const [dr, dc] of DIRS4) {
            const nr = row + dr, nc = col + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

            const v = nr * cols + nc;
            if (W[v] === Infinity || closedSelf[v]) continue;

            // forward pays for the cell it enters (v); backward move v -> i pays for i
            const ng = gi + (forward ? W[v] : W[i]);

            if (ng < gSelf[v]) {
                gSelf[v] = ng;
                parSelf[v] = i;
                open.push({ i: v, g: ng, distance: ng + h(v) });

                if (gOther[v] !== Infinity && ng + gOther[v] < mu) {
                    mu = ng + gOther[v];
                    meet = v;
                }
            }
        }

        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return;
            await waitFrame(timer);
        }
    }

    if (mu === Infinity) {
        reportNoPath(canvas, processed, timer);
        return null;
    }

    // start -> meet (forward parents), then meet -> goal (backward parents)
    const idxs = chainOf(parF, meet, S);
    for (let cur = parB[meet]; cur !== -1; cur = parB[cur]) idxs.push(cur);

    const path = toCells(idxs, cols);
    const time = timer.read();

    if (!(await paintPath(canvas, drawCell, path))) return;

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: processed,
        cost: pathCost(W, cols, path),
        length: path.length,
        time,
        status: "Done"
    });

    return path;
}

// ---------- Jump Point Search ----------
// A* on an 8-direction grid that skips straight over symmetric cells: instead of
// pushing every neighbor it "jumps" along a line until it finds something interesting
// (the goal, or a cell next to a wall corner). Pale blue = cells scanned while jumping,
// solid blue = jump points that were actually expanded.
//
// JPS assumes every walkable cell costs the same, so it ignores terrain weights while
// searching (water/walls still block). On the Perlin map the cost column will show
// what that costs you compared with the weighted algorithms.
async function jumpPointSearch(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {

    const timer = makeTimer();

    const { rows, cols, N, W, free } = gridInfo(grid);
    if (!rows || !cols) return null;

    const S = start.row * cols + start.col;
    const G = finish.row * cols + finish.col;

    if (W[S] === Infinity || W[G] === Infinity) {
        reportNoPath(canvas, 0, timer);
        return null;
    }

    // octile distance: the true length of the shortest 8-direction route on an empty grid
    const heuristic = i => {
        const dr = Math.abs(Math.floor(i / cols) - finish.row);
        const dc = Math.abs((i % cols) - finish.col);
        return Math.max(dr, dc) + (SQRT2 - 1) * Math.min(dr, dc);
    };

    const g = new Float64Array(N).fill(Infinity);
    const parent = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const painted = new Uint8Array(N);        // so every cell is only drawn once
    let scanned = 0;

    const SCAN = "#a9b0f5", JUMP = "#646fe6";

    const scan = (r, c) => {
        const i = r * cols + c;
        if (!painted[i]) {
            painted[i] = 1;
            scanned++;
            drawCell(canvas, r, c, SCAN);
        }
        return i;
    };

    // Jump along a straight line. Returns the jump point's index, or -1 if the line dead-ends.
    // A cell is a jump point if it is the goal or has a "forced neighbor":
    // a free cell beside us whose diagonal-behind cell is blocked.
    const jumpStraight = (r, c, dr, dc) => {
        while (true) {
            r += dr; c += dc;
            if (!free(r, c)) return -1;

            const i = scan(r, c);
            if (i === G) return i;

            if (dr === 0) {            // moving horizontally
                if ((!free(r - 1, c - dc) && free(r - 1, c)) ||
                    (!free(r + 1, c - dc) && free(r + 1, c))) return i;
            } else {                   // moving vertically
                if ((!free(r - dr, c - 1) && free(r, c - 1)) ||
                    (!free(r - dr, c + 1) && free(r, c + 1))) return i;
            }
        }
    };

    // Jump along a diagonal. A diagonal step needs both side cells free (no corner cutting).
    // A diagonal cell is a jump point if a straight jump from it (horizontal or vertical) finds one.
    const jumpDiagonal = (r, c, dr, dc) => {
        while (true) {
            if (!(free(r + dr, c) && free(r, c + dc))) return -1;
            r += dr; c += dc;
            if (!free(r, c)) return -1;

            const i = scan(r, c);
            if (i === G) return i;

            if (jumpStraight(r, c, 0, dc) !== -1 || jumpStraight(r, c, dr, 0) !== -1) return i;
        }
    };

    // which directions are worth jumping in, given where we came from
    const directions = (r, c, p) => {
        if (p === -1) return DIRS8;

        const dr = Math.sign(r - Math.floor(p / cols));
        const dc = Math.sign(c - (p % cols));

        if (dr !== 0 && dc !== 0) return [[dr, dc], [dr, 0], [0, dc]];

        const out = [[dr, dc]];
        if (dr === 0) {
            for (const s of [-1, 1]) {
                if (!free(r + s, c - dc) && free(r + s, c)) out.push([s, 0], [s, dc]);
            }
        } else {
            for (const s of [-1, 1]) {
                if (!free(r - dr, c + s) && free(r, c + s)) out.push([0, s], [dr, s]);
            }
        }
        return out;
    };

    const queue = new MinHeap();
    g[S] = 0;
    queue.push({ i: S, g: 0, distance: heuristic(S) });

    let processed = 0;

    while (queue.length > 0) {
        const { i, g: gi } = queue.pop();
        if (closed[i] || gi !== g[i]) continue;

        closed[i] = 1;
        processed++;

        const row = Math.floor(i / cols), col = i % cols;
        painted[i] = 1;
        drawCell(canvas, row, col, JUMP);

        if (i === G) break;

        for (const [dr, dc] of directions(row, col, parent[i])) {
            const j = (dr !== 0 && dc !== 0)
                ? jumpDiagonal(row, col, dr, dc)
                : jumpStraight(row, col, dr, dc);

            if (j === -1 || closed[j]) continue;

            const ng = gi + Math.hypot(Math.floor(j / cols) - row, (j % cols) - col);
            if (ng < g[j]) {
                g[j] = ng;
                parent[j] = i;
                queue.push({ i: j, g: ng, distance: ng + heuristic(j) });
            }
        }

        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return;
            await waitFrame(timer);
        }
    }

    if (g[G] === Infinity) {
        reportNoPath(canvas, processed, timer);
        return null;
    }

    // the parent chain only holds jump points: fill in the cells between them
    const jumpPoints = chainOf(parent, G, S);
    const idxs = [jumpPoints[0]];
    for (let k = 1; k < jumpPoints.length; k++) {
        let r = Math.floor(idxs[idxs.length - 1] / cols), c = idxs[idxs.length - 1] % cols;
        const tr = Math.floor(jumpPoints[k] / cols), tc = jumpPoints[k] % cols;
        const sr = Math.sign(tr - r), sc = Math.sign(tc - c);
        while (r !== tr || c !== tc) {
            r += sr; c += sc;
            idxs.push(r * cols + c);
        }
    }

    const path = toCells(idxs, cols);
    const time = timer.read();

    if (!(await paintPath(canvas, drawCell, path))) return;

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: processed,
        cost: pathCost(W, cols, path),
        length: path.length,
        time,
        status: `Done (${scanned} cells scanned)`
    });

    return path;
}

// ---------- Theta* ----------
// A* where a cell's parent doesn't have to be a neighbor: if the parent's parent can
// see the new cell in a straight line, we link straight to it. That gives any-angle
// paths without a smoothing pass afterwards.
//
// Weighted twist: on a plain grid the shortcut is always shorter, but with terrain it can
// cut through forest/sand. So both options (via the neighbor, or via the shortcut) are
// priced with real terrain cost and the cheaper one wins.
async function thetaStar(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}) {

    const timer = makeTimer();

    const info = gridInfo(grid);
    const { rows, cols, N, W, free, cellPx } = info;
    if (!rows || !cols) return null;

    const S = start.row * cols + start.col;
    const G = finish.row * cols + finish.col;

    if (W[S] === Infinity || W[G] === Infinity) {
        reportNoPath(canvas, 0, timer);
        return null;
    }

    // straight-line distance never overestimates (every cell costs at least 1)
    const heuristic = i =>
        Math.hypot(Math.floor(i / cols) - finish.row, (i % cols) - finish.col);

    const g = new Float64Array(N).fill(Infinity);
    const parent = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);

    const queue = new MinHeap();
    g[S] = 0;
    parent[S] = S;
    queue.push({ i: S, g: 0, distance: heuristic(S) });

    let processed = 0;

    while (queue.length > 0) {
        const { i, g: gi } = queue.pop();
        if (closed[i] || gi !== g[i]) continue;

        closed[i] = 1;
        processed++;

        const row = Math.floor(i / cols), col = i % cols;
        drawCell(canvas, row, col, "#646fe6");

        if (i === G) break;

        const p = parent[i];
        const pr = Math.floor(p / cols), pc = p % cols;

        for (const [dr, dc] of DIRS8) {
            const nr = row + dr, nc = col + dc;
            if (!free(nr, nc)) continue;
            if (dr !== 0 && dc !== 0 && !(free(row + dr, col) && free(row, col + dc))) continue;

            const v = nr * cols + nc;
            if (closed[v]) continue;

            // option 1: walk from this cell
            let best = gi + W[v] * (dr !== 0 && dc !== 0 ? SQRT2 : 1);
            let via = i;

            // option 2: link straight to the parent if it can see v
            if (p !== i) {
                const line = walkLine(info, pr, pc, nr, nc);
                if (line !== Infinity && g[p] + line < best) {
                    best = g[p] + line;
                    via = p;
                }
            }

            if (best < g[v]) {
                g[v] = best;
                parent[v] = via;
                queue.push({ i: v, g: best, distance: best + heuristic(v) });
            }
        }

        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return;
            await waitFrame(timer);
        }
    }

    if (g[G] === Infinity) {
        reportNoPath(canvas, processed, timer);
        return null;
    }

    // waypoints (the any-angle path), then every cell the straight segments cross
    const waypoints = chainOf(parent, G, S);
    const idxs = [S];
    for (let k = 1; k < waypoints.length; k++) {
        const a = waypoints[k - 1], b = waypoints[k];
        walkLine(info, Math.floor(a / cols), a % cols, Math.floor(b / cols), b % cols, idxs);
    }

    const path = toCells(idxs, cols);
    const time = timer.read();

    if (!(await paintPath(canvas, drawCell, path))) return;

    // Theta*'s own result is the straight-line path, so it is always drawn
    // (it doesn't depend on the Shift+M smoothing toggle)
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, cellPx * 0.6);
    ctx.strokeStyle = "red";
    ctx.beginPath();
    waypoints.forEach((w, k) => {
        const x = (w % cols) * cellPx + cellPx / 2;
        const y = Math.floor(w / cols) * cellPx + cellPx / 2;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // cost = length of the straight-line path itself (what Theta* optimized), not the
    // stair-stepped cells under it, which would overstate any line that isn't 0/45/90 degrees
    window.reportStats?.(canvas, {
        explored: processed,
        cost: Math.round(g[G] * 100) / 100,
        length: path.length,
        time,
        status: `Done (${waypoints.length} waypoints)`
    });

    return path;
}

// ---------- HPA* (hierarchical path-finding A*) ----------
// 1. Cut the map into square clusters.
// 2. Wherever two clusters touch along a run of open cells, put an entrance (yellow dots).
// 3. Inside each cluster, work out the cost between every pair of its entrances.
// 4. Search only that small graph of entrances with A* (blue dots + lines).
// 5. Expand each hop of the answer back into real cells.
//
// 4-directional like your A*, so the costs are comparable. It is fast but only
// near-optimal: the path has to pass through entrances.
async function hpaStar(canvas, grid, drawCell, start = { row: 0, col: 0}, finish = { row: (grid.length - 1), col: (grid[0].length - 1)}, options = {}) {

    const timer = makeTimer();

    const { rows, cols, N, W, free, cellPx } = gridInfo(grid);
    if (!rows || !cols) return null;

    const S = start.row * cols + start.col;
    const G = finish.row * cols + finish.col;

    if (W[S] === Infinity || W[G] === Infinity) {
        reportNoPath(canvas, 0, timer);
        return null;
    }

    const K = options.clusterSize ?? Math.max(4, Math.round(Math.sqrt(Math.max(rows, cols))));
    const CR = Math.ceil(rows / K);
    const CC = Math.ceil(cols / K);

    const clusterOf = i => Math.floor(Math.floor(i / cols) / K) * CC + Math.floor((i % cols) / K);
    const boundsOf = id => {
        const cr = Math.floor(id / CC), cc = id % CC;
        return {
            r0: cr * K, c0: cc * K,
            r1: Math.min(rows, (cr + 1) * K) - 1,
            c1: Math.min(cols, (cc + 1) * K) - 1
        };
    };

    // ---- the abstract graph ----
    const nodeAt = new Int32Array(N).fill(-1);     // cell -> node id
    const nodeCell = [];                           // node id -> cell
    const edges = [];                              // node id -> [{ to, cost, inter }]
    const clusterNodes = Array.from({ length: CR * CC }, () => []);

    const addNode = cell => {
        if (nodeAt[cell] !== -1) return nodeAt[cell];
        const id = nodeCell.length;
        nodeAt[cell] = id;
        nodeCell.push(cell);
        edges.push([]);
        clusterNodes[clusterOf(cell)].push(id);
        return id;
    };

    // an entrance: two touching cells in different clusters
    const link = (a, b) => {
        const na = addNode(a), nb = addNode(b);
        edges[na].push({ to: nb, cost: W[b], inter: true });
        edges[nb].push({ to: na, cost: W[a], inter: true });
        drawDot(canvas, grid, Math.floor(a / cols), a % cols, "#ffd23f");
        drawDot(canvas, grid, Math.floor(b / cols), b % cols, "#ffd23f");
    };

    // short runs get one entrance in the middle, longer ones get both ends (and the middle if long)
    const placeRun = run => {
        const n = run.length;
        if (n <= 3) link(...run[Math.floor(n / 2)]);
        else {
            link(...run[0]);
            if (n >= 8) link(...run[Math.floor(n / 2)]);
            link(...run[n - 1]);
        }
    };

    // ---- cluster outlines ----
    {
        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 1; c < CC; c++) { ctx.moveTo(c * K * cellPx, 0); ctx.lineTo(c * K * cellPx, rows * cellPx); }
        for (let r = 1; r < CR; r++) { ctx.moveTo(0, r * K * cellPx); ctx.lineTo(cols * cellPx, r * K * cellPx); }
        ctx.stroke();
        ctx.restore();
    }

    // ---- pass 1: entrances between neighboring clusters ----
    let built = 0;
    for (let cr = 0; cr < CR; cr++) {
        for (let cc = 0; cc < CC; cc++) {
            const b = boundsOf(cr * CC + cc);

            // border with the cluster to the right
            if (cc < CC - 1) {
                let run = [];
                for (let r = b.r0; r <= b.r1; r++) {
                    if (free(r, b.c1) && free(r, b.c1 + 1)) {
                        run.push([r * cols + b.c1, r * cols + b.c1 + 1]);
                    } else if (run.length) { placeRun(run); run = []; }
                }
                if (run.length) placeRun(run);
            }

            // border with the cluster below
            if (cr < CR - 1) {
                let run = [];
                for (let c = b.c0; c <= b.c1; c++) {
                    if (free(b.r1, c) && free(b.r1 + 1, c)) {
                        run.push([b.r1 * cols + c, (b.r1 + 1) * cols + c]);
                    } else if (run.length) { placeRun(run); run = []; }
                }
                if (run.length) placeRun(run);
            }

            if (++built % Math.ceil(batchSize / 5) === 0) {
                if (window.stopAlgorithm) return;
                await waitFrame(timer);
            }
        }
    }

    // Dijkstra confined to one cluster. Stops early once `target` is settled.
    // Uses cluster-local indices so the arrays stay tiny.
    const localSearch = (src, b, target = -1) => {
        const w = b.c1 - b.c0 + 1, h = b.r1 - b.r0 + 1;
        const local = cell => (Math.floor(cell / cols) - b.r0) * w + ((cell % cols) - b.c0);
        const global = li => (b.r0 + Math.floor(li / w)) * cols + (b.c0 + (li % w));

        const dist = new Float64Array(w * h).fill(Infinity);
        const par = new Int32Array(w * h).fill(-1);
        const done = new Uint8Array(w * h);
        const heap = new MinHeap();

        const s = local(src);
        const t = target === -1 ? -1 : local(target);
        dist[s] = 0;
        heap.push({ i: s, distance: 0 });

        while (heap.length > 0) {
            const { i, distance } = heap.pop();
            if (done[i]) continue;
            done[i] = 1;
            if (i === t) break;

            const r = Math.floor(i / w), c = i % w;
            for (const [dr, dc] of DIRS4) {
                const nr = r + dr, nc = c + dc;
                if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;

                const ni = nr * w + nc;
                const wt = W[(b.r0 + nr) * cols + (b.c0 + nc)];
                if (wt === Infinity || done[ni]) continue;

                const nd = distance + wt;
                if (nd < dist[ni]) {
                    dist[ni] = nd;
                    par[ni] = i;
                    heap.push({ i: ni, distance: nd });
                }
            }
        }
        return { dist, par, local, global };
    };

    // ---- pass 2: cost between every pair of entrances inside each cluster ----
    for (let id = 0; id < CR * CC; id++) {
        const ns = clusterNodes[id];
        if (ns.length < 2) continue;
        const b = boundsOf(id);

        for (const u of ns) {
            const res = localSearch(nodeCell[u], b);
            for (const v of ns) {
                if (v === u) continue;
                const d = res.dist[res.local(nodeCell[v])];
                if (d < Infinity) edges[u].push({ to: v, cost: d, inter: false });
            }
        }
    }

    const buildTime = timer.read();

    // ---- plug the start and goal into the graph ----
    const startNew = nodeAt[S] === -1;
    const startNode = addNode(S);
    if (startNew) {
        const cl = clusterOf(S);
        const res = localSearch(S, boundsOf(cl));
        for (const v of clusterNodes[cl]) {
            if (v === startNode) continue;
            const d = res.dist[res.local(nodeCell[v])];
            if (d < Infinity) edges[startNode].push({ to: v, cost: d, inter: false });
        }
    }

    const goalNew = nodeAt[G] === -1;
    const goalNode = addNode(G);
    if (goalNew) {
        const cl = clusterOf(G);
        const b = boundsOf(cl);
        for (const u of clusterNodes[cl]) {
            if (u === goalNode) continue;
            const res = localSearch(nodeCell[u], b, G);
            const d = res.dist[res.local(G)];
            if (d < Infinity) edges[u].push({ to: goalNode, cost: d, inter: false });
        }
    }

    drawDot(canvas, grid, start.row, start.col, "aqua", 3);
    drawDot(canvas, grid, finish.row, finish.col, "red", 3);

    // ---- A* over the abstract graph ----
    const V = nodeCell.length;
    const heuristic = id =>
        Math.abs(Math.floor(nodeCell[id] / cols) - finish.row) + Math.abs((nodeCell[id] % cols) - finish.col);

    const gScore = new Float64Array(V).fill(Infinity);
    const parentNode = new Int32Array(V).fill(-1);
    const parentEdge = new Array(V).fill(null);
    const closed = new Uint8Array(V);

    const queue = new MinHeap();
    gScore[startNode] = 0;
    queue.push({ i: startNode, g: 0, distance: heuristic(startNode) });

    const ctx = canvas.getContext("2d");
    const center = cell => [(cell % cols) * cellPx + cellPx / 2, Math.floor(cell / cols) * cellPx + cellPx / 2];

    let processed = 0;

    while (queue.length > 0) {
        const { i, g: gi } = queue.pop();
        if (closed[i] || gi !== gScore[i]) continue;

        closed[i] = 1;
        processed++;

        // draw the hop that reached this node, and the node itself
        if (parentNode[i] !== -1) {
            const [x1, y1] = center(nodeCell[parentNode[i]]);
            const [x2, y2] = center(nodeCell[i]);
            ctx.save();
            ctx.strokeStyle = "#646fe6";
            ctx.lineWidth = Math.max(1, cellPx * 0.5);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.restore();
        }
        drawDot(canvas, grid, Math.floor(nodeCell[i] / cols), nodeCell[i] % cols, "#646fe6", 3);

        if (i === goalNode) break;

        for (const e of edges[i]) {
            if (closed[e.to]) continue;
            const ng = gi + e.cost;
            if (ng < gScore[e.to]) {
                gScore[e.to] = ng;
                parentNode[e.to] = i;
                parentEdge[e.to] = e;
                queue.push({ i: e.to, g: ng, distance: ng + heuristic(e.to) });
            }
        }

        if (processed % batchSize === 0) {
            if (window.stopAlgorithm) return;
            await waitFrame(timer);
        }
    }

    if (gScore[goalNode] === Infinity) {
        reportNoPath(canvas, processed, timer);
        return null;
    }

    // ---- refine: turn every hop into real cells ----
    const hops = chainOf(parentNode, goalNode, startNode);
    const idxs = [S];
    for (let k = 1; k < hops.length; k++) {
        const a = nodeCell[hops[k - 1]], b = nodeCell[hops[k]];
        if (parentEdge[hops[k]].inter) {
            idxs.push(b);
        } else {
            const res = localSearch(a, boundsOf(clusterOf(a)), b);
            const la = res.local(a);
            const seg = [];
            for (let li = res.local(b); li !== la; li = res.par[li]) seg.push(res.global(li));
            seg.reverse();
            idxs.push(...seg);
        }
    }

    const path = toCells(idxs, cols);
    const time = timer.read();

    if (!(await paintPath(canvas, drawCell, path))) return;

    window.drawSmoothed?.(canvas, path);

    window.reportStats?.(canvas, {
        explored: processed,
        cost: pathCost(W, cols, path),
        length: path.length,
        time,
        status: `Done (${V} nodes, build ${buildTime.toFixed(1)} ms)`
    });

    return path;
}

export {
    bfs,
    dijkstra,
    A_star,
    dStarLite,
    aStarReplan,
    flowField,
    greedyBestFirst,
    jumpPointSearch,
    bidirectionalAStar,
    thetaStar,
    hpaStar
};