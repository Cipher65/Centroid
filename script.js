document.addEventListener('DOMContentLoaded', () => {
    const inputs = {
        w: document.getElementById('w'),
        t: document.getElementById('t'),
        theta: document.getElementById('theta'),
        L: document.getElementById('L'),
        wc: document.getElementById('wc'),
        tc: document.getElementById('tc')
    };

    const results = {
        area: document.getElementById('res-area'),
        xc: document.getElementById('res-xc'),
        yc: document.getElementById('res-yc'),
        check: document.getElementById('res-check')
    };

    const canvas = document.getElementById('shapeCanvas');
    const ctx = canvas.getContext('2d');
    const vertexTableBody = document.querySelector('#vertex-table tbody');

    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    let currentVertices = [];

    const defaults = {
        w: 970,
        t: 34,
        theta: 35,
        L: 300,
        wc: 620,
        tc: 34
    };

    calculateAll();

    document.getElementById('calc-btn').addEventListener('click', calculateAll);

    Object.keys(inputs).forEach(key => {
        inputs[key].addEventListener('input', calculateAll);
        inputs[key].addEventListener('change', calculateAll);
    });

    document.getElementById('zoom-in').addEventListener('click', () => updateZoom(1.2));
    document.getElementById('zoom-out').addEventListener('click', () => updateZoom(0.8));
    document.getElementById('reset-view').addEventListener('click', resetView);

    function calculateAll() {
        const params = {
            w: parseFloat(inputs.w.value) || defaults.w,
            t: parseFloat(inputs.t.value) || defaults.t,
            theta: parseFloat(inputs.theta.value) || defaults.theta,
            L: parseFloat(inputs.L.value) || defaults.L,
            wc: parseFloat(inputs.wc.value) || defaults.wc,
            tc: parseFloat(inputs.tc.value) || defaults.tc
        };

        const vertices = generateVertices(params);
        currentVertices = vertices;
        
        const area = calculateArea(vertices);
        const centroid = calculateCentroid(vertices, area);
        const t_average = (params.t + params.tc) / 2;
        const status = checkCentroid(centroid.y, t_average);

        updateResults(area, centroid, status);
        updateTable(vertices);
        drawShape(vertices);

        console.log('=== VERIFICACIÓN PDF ===');
        console.log('r1 =', calculateR1(params).toFixed(3), '(PDF: 628.494)');
        console.log('V1 = [', vertices[1].x.toFixed(3), ',', vertices[1].y.toFixed(3), '] (PDF: [514.832, 360.489])');
        console.log('V2 = [', vertices[2].x.toFixed(3), ',', vertices[2].y.toFixed(3), '] (PDF: [495.3, 388.34])');
        console.log('V3 = [', vertices[3].x.toFixed(3), ',', vertices[3].y.toFixed(3), '] (PDF: [-299.247, -168.029])');
        console.log('Área =', area.toFixed(2), 'mm² (PDF: 54464.72)');
        console.log('xc =', centroid.x.toFixed(3), 'mm (PDF: 58.608)');
        console.log('yc =', centroid.y.toFixed(3), 'mm (PDF: -71.04)');
    }

    // ✅ FÓRMULA DEL PDF: r₁ = w - L - tc/cos(θ)
    function calculateR1(p) {
        const thetaRad = p.theta * Math.PI / 180;
        return p.w - p.L - p.tc / Math.cos(thetaRad);
    }

    function generateVertices(p) {
        const thetaDeg = p.theta;
        const thetaRad = thetaDeg * Math.PI / 180;
        const verts = [];
        
        // r₁ = w - L - tc/cos(θ) = 628.494
        const r1 = calculateR1(p);
        
        // V0 = [0, 0]
        verts.push({x: 0, y: 0});
        
        // V1 = [r₁·cos(θ), r₁·sin(θ)]
        const v1x = r1 * Math.cos(thetaRad);
        const v1y = r1 * Math.sin(thetaRad);
        verts.push({x: v1x, y: v1y});
        
        // ✅ V2 = V1 + [t·cos(θ + π/2), t·sin(θ + π/2)] ← CORREGIDO: +π/2
        const v2x = v1x + p.t * Math.cos(thetaRad + Math.PI/2);
        const v2y = v1y + p.t * Math.sin(thetaRad + Math.PI/2);
        verts.push({x: v2x, y: v2y});
        
        // V3 = V2 + [w·cos(π + θ), w·sin(π + θ)]
        const v3x = v2x + p.w * Math.cos(Math.PI + thetaRad);
        const v3y = v2y + p.w * Math.sin(Math.PI + thetaRad);
        verts.push({x: v3x, y: v3y});
        
        // V4 = V3 + [t·cos(3π/2 + θ), t·sin(3π/2 + θ)]
        const v4x = v3x + p.t * Math.cos(3*Math.PI/2 + thetaRad);
        const v4y = v3y + p.t * Math.sin(3*Math.PI/2 + thetaRad);
        verts.push({x: v4x, y: v4y});
        
        // V5 = V4 + [L·cos(θ), L·sin(θ)]
        const v5x = v4x + p.L * Math.cos(thetaRad);
        const v5y = v4y + p.L * Math.sin(thetaRad);
        verts.push({x: v5x, y: v5y});
        
        // V6 = V5 + [wc·cos(3π/2), wc·sin(3π/2)]
        const v6x = v5x + p.wc * Math.cos(3*Math.PI/2);
        const v6y = v5y + p.wc * Math.sin(3*Math.PI/2);
        verts.push({x: v6x, y: v6y});
        
        // V7 = V6 + [tc, 0]
        const v7x = v6x + p.tc;
        const v7y = v6y;
        verts.push({x: v7x, y: v7y});
        
        // V8 = [0, 0]
        verts.push({x: 0, y: 0});
        
        return verts;
    }

    function calculateArea(verts) {
        const n = verts.length - 1;
        let sum = 0;
        
        for (let i = 0; i < n; i++) {
            sum += verts[i].x * verts[i+1].y - verts[i+1].x * verts[i].y;
        }
        
        return Math.abs(sum / 2);
    }

    function calculateCentroid(verts, area) {
        const n = verts.length - 1;
        let cx = 0;
        let cy = 0;
        
        for (let i = 0; i < n; i++) {
            const xi = verts[i].x;
            const yi = verts[i].y;
            const xi1 = verts[i+1].x;
            const yi1 = verts[i+1].y;
            
            const cross = xi * yi1 - xi1 * yi;
            
            cx += (xi + xi1) * cross;
            cy += (yi + yi1) * cross;
        }
        
        const factor = 1 / (6 * area);
        
        return {
            x: cx * factor,
            y: cy * factor
        };
    }

    function checkCentroid(yc, t_average) {
        if (Math.abs(yc) > 1.5 * t_average) {
            return "revise";
        } else {
            return "ok";
        }
    }

    function updateResults(area, centroid, status) {
        results.area.textContent = area.toFixed(2) + ' mm²';
        results.xc.textContent = centroid.x.toFixed(3) + ' mm';
        results.yc.textContent = centroid.y.toFixed(3) + ' mm';
        results.check.textContent = status.toUpperCase();
        results.check.className = status === 'ok' ? 'ok' : '';
    }

    function updateTable(verts) {
        vertexTableBody.innerHTML = '';
        verts.forEach((v, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `<td>V${index}</td><td>${v.x.toFixed(3)}</td><td>${v.y.toFixed(3)}</td>`;
            vertexTableBody.appendChild(row);
        });
    }

    function drawShape(verts) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        autoScale(verts);
        
        ctx.save();
        ctx.translate(canvas.width/2 + offsetX, canvas.height/2 + offsetY);
        ctx.scale(scale, -scale);
        
        ctx.beginPath();
        ctx.moveTo(verts[0].x, verts[0].y);
        for (let i = 1; i < verts.length; i++) {
            ctx.lineTo(verts[i].x, verts[i].y);
        }
        ctx.closePath();
        
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 2/scale;
        ctx.stroke();
        ctx.fillStyle = 'rgba(52, 152, 219, 0.2)';
        ctx.fill();
        
        const c = calculateCentroid(verts, calculateArea(verts));
        ctx.beginPath();
        ctx.arc(c.x, c.y, 5/scale, 0, Math.PI*2);
        ctx.fillStyle = '#e74c3c';
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(-1000, 0);
        ctx.lineTo(1000, 0);
        ctx.moveTo(0, -1000);
        ctx.lineTo(0, 1000);
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1/scale;
        ctx.stroke();
        
        ctx.restore();
    }

    function autoScale(verts) {
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        verts.forEach(v => {
            if (v.x < minX) minX = v.x;
            if (v.x > maxX) maxX = v.x;
            if (v.y < minY) minY = v.y;
            if (v.y > maxY) maxY = v.y;
        });
        
        const rangeX = maxX - minX;
        const rangeY = maxY - minY;
        const maxRange = Math.max(rangeX, rangeY);
        
        if (maxRange > 0) {
            scale = (Math.min(canvas.width, canvas.height) * 0.7) / maxRange;
            offsetX = -((maxX + minX)/2) * scale;
            offsetY = -((maxY + minY)/2) * scale;
        }
    }

    function updateZoom(factor) {
        scale *= factor;
        if (currentVertices.length > 0) {
            drawShape(currentVertices);
        }
    }

    function resetView() {
        scale = 1;
        offsetX = 0;
        offsetY = 0;
        if (currentVertices.length > 0) {
            drawShape(currentVertices);
        }
    }
});