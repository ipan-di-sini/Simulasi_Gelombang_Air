(() => {
    // ====== 1. PHYSICS ENGINE ======
    const Nx = 150,
        Ny = 150;
    const dx = 1.0;
    let c = 1.0;
    let gamma = 0.02;
    let A = 5.0;
    let sigma = 4;

    const safety = 0.95;
    const cflLimit = 1 / Math.sqrt(2);
    let dt = (safety * dx * cflLimit) / c;

    const N = Nx * Ny;
    let uPrev = new Float32Array(N);
    let uCurr = new Float32Array(N);
    let uNext = new Float32Array(N);

    function idx(i, j) {
        return i + j * Nx;
    }

    function applyBoundary(arr) {
        for (let i = 0; i < Nx; i++) {
            arr[idx(i, 0)] = 0;
            arr[idx(i, Ny - 1)] = 0;
        }
        for (let j = 0; j < Ny; j++) {
            arr[idx(0, j)] = 0;
            arr[idx(Nx - 1, j)] = 0;
        }
    }

    function step() {
        const r = (c * dt) / dx;
        const r2 = r * r;

        for (let j = 1; j < Ny - 1; j++) {
            for (let i = 1; i < Nx - 1; i++) {
                const k = idx(i, j);
                const lap =
                    uCurr[idx(i + 1, j)] +
                    uCurr[idx(i - 1, j)] +
                    uCurr[idx(i, j + 1)] +
                    uCurr[idx(i, j - 1)] -
                    4 * uCurr[k];

                let unp1 = 2 * uCurr[k] - uPrev[k] + r2 * lap;
                unp1 -= gamma * dt * (uCurr[k] - uPrev[k]);
                uNext[k] = unp1;
            }
        }
        applyBoundary(uNext);
        const tmp = uPrev;
        uPrev = uCurr;
        uCurr = uNext;
        uNext = tmp;
    }

    function disturb(cx, cy) {
        for (let j = 0; j < Ny; j++) {
            for (let i = 0; i < Nx; i++) {
                const dxp = i - cx;
                const dyp = j - cy;
                const r2 = dxp * dxp + dyp * dyp;
                const add = A * Math.exp(-r2 / (2 * sigma * sigma));
                uCurr[idx(i, j)] += add;
                uPrev[idx(i, j)] += add;
            }
        }
    }

    // ====== 2. RENDERING ENGINE ======
    const cv = document.getElementById("cv");
    const ctx = cv.getContext("2d", { alpha: false });
    const off = document.createElement("canvas");
    off.width = Nx;
    off.height = Ny;
    const offCtx = off.getContext("2d");
    const imgData = offCtx.createImageData(Nx, Ny);

    let paused = false;
    let isAutoRain = true; // Default ON agar otomatis gerak

    function render() {
        const data = imgData.data;
        for (let j = 1; j < Ny - 1; j++) {
            for (let i = 1; i < Nx - 1; i++) {
                const k = idx(i, j);
                const val = uCurr[k];

                // Shading Logic
                const dxVal = uCurr[idx(i + 1, j)] - uCurr[idx(i - 1, j)];
                const dyVal = uCurr[idx(i, j + 1)] - uCurr[idx(i, j - 1)];
                let shading = (dxVal - dyVal) * 20;

                let r = 20;
                let g = 80;
                let b = 170; // Blue base
                g += val * 10;
                b += val * 10;
                r += shading * 3;
                g += shading * 3;
                b += shading * 3;
                if (shading > 10) {
                    r += 40;
                    g += 40;
                    b += 40;
                }

                const p = 4 * k;
                data[p + 0] = Math.min(255, Math.max(0, r));
                data[p + 1] = Math.min(255, Math.max(0, g));
                data[p + 2] = Math.min(255, Math.max(0, b));
                data[p + 3] = 255;
            }
        }
        offCtx.putImageData(imgData, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(off, 0, 0, cv.width, cv.height);
    }

    // ====== 3. LOOP LOGIC ======
    function loop() {
        if (!paused) {
            step();

            if (isAutoRain) {
                // Probabilitas 5% setiap frame akan jatuh tetesan air baru
                if (Math.random() < 0.05) {
                    // Lokasi acak
                    const rx = Math.floor(Math.random() * (Nx - 10)) + 5;
                    const ry = Math.floor(Math.random() * (Ny - 10)) + 5;
                    disturb(rx, ry);
                }
            }
        }
        render();
        requestAnimationFrame(loop);
    }

    // --- UI Handlers ---
    function recomputeDt() {
        dt = (safety * dx * cflLimit) / c;
        document.getElementById("dtVal").textContent = dt.toFixed(4) + " ms";
    }

    function setUI() {
        document.getElementById("cVal").textContent = c.toFixed(2);
        document.getElementById("gVal").textContent = gamma.toFixed(3);
        document.getElementById("aVal").textContent = A.toFixed(1);
        document.getElementById("sVal").textContent = sigma.toFixed(0);
        recomputeDt();
    }

    // Checkbox Auto Rain Handler
    document.getElementById("chkAutoRain").onchange = (e) => {
        isAutoRain = e.target.checked;
    };

    document.getElementById("btnToggle").onclick = function () {
        paused = !paused;
        this.textContent = paused ? "▶ Resume" : "⏸ Pause";
        this.classList.toggle("active");
    };

    document.getElementById("btnReset").onclick = () => {
        uPrev.fill(0);
        uCurr.fill(0);
        uNext.fill(0);
    };

    document.getElementById("c").oninput = (e) => {
        c = parseFloat(e.target.value);
        document.getElementById("cVal").textContent = c.toFixed(2);
        recomputeDt();
    };

    document.getElementById("g").oninput = (e) => {
        gamma = parseFloat(e.target.value);
        document.getElementById("gVal").textContent = gamma.toFixed(3);
    };

    document.getElementById("a").oninput = (e) => {
        A = parseFloat(e.target.value);
        document.getElementById("aVal").textContent = A.toFixed(1);
    };

    document.getElementById("s").oninput = (e) => {
        sigma = parseFloat(e.target.value);
        document.getElementById("sVal").textContent = sigma.toFixed(0);
    };

    // Mouse interaction still works if needed
    let isDragging = false;
    cv.addEventListener("mousedown", () => (isDragging = true));
    cv.addEventListener("mouseup", () => (isDragging = false));
    cv.addEventListener("mousemove", (ev) => {
        if (!isDragging) return;
        const rect = cv.getBoundingClientRect();
        const x = (ev.clientX - rect.left) / rect.width;
        const y = (ev.clientY - rect.top) / rect.height;
        disturb(Math.floor(x * Nx), Math.floor(y * Ny));
    });

    cv.addEventListener("click", (ev) => {
        const rect = cv.getBoundingClientRect();
        const x = (ev.clientX - rect.left) / rect.width;
        const y = (ev.clientY - rect.top) / rect.height;
        disturb(Math.floor(x * Nx), Math.floor(y * Ny));
    });

    setUI();
    loop();
})();