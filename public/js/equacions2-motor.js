function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randNonZero(min, max) {
    let n = 0;
    while (n === 0) n = randInt(min, max);
    return n;
}

function formatarEquacio2nGrau(a, b, c) {
    const parts = [];

    if (a === 1) parts.push('x²');
    else if (a === -1) parts.push('-x²');
    else parts.push(`${a}x²`);

    if (b !== 0) {
        const signe = b > 0 ? ' + ' : ' - ';
        const absB = Math.abs(b);
        const coefB = absB === 1 ? '' : absB;
        parts.push(`${signe}${coefB}x`);
    }

    if (c !== 0) {
        const signe = c > 0 ? ' + ' : ' - ';
        parts.push(`${signe}${Math.abs(c)}`);
    }

    return `${parts.join('')} = 0`;
}

function generarEquacio2nGrau(nivell) {
    const senseSolucio = Math.random() < 0.20; // ~20% sense solució real
    let a, b, c;

    // =========================================================
    // CAS A: SENSE SOLUCIÓ REAL (~20% de les vegades)
    // =========================================================
    if (senseSolucio) {
        if (nivell === 1) {
            // Incompleta ax^2 + c = 0 amb a i c del mateix signe
            a = randInt(1, 3) * (Math.random() < 0.8 ? 1 : -1);
            const r = randInt(1, 10);
            b = 0;
            c = a * (r * r); // Mateix signe que a -> x^2 = -r^2
        } else {
            // Completa a(x - h)^2 + k = 0 amb a i k del mateix signe
            const rangH = nivell === 2 ? 4 : (nivell === 3 ? 7 : 12);
            a = Math.random() < 0.7 ? 1 : randNonZero(-2, 2);
            const h = randNonZero(-rangH, rangH);
            const k = a * randInt(1, 8); // Mateix signe que a -> discriminant < 0

            b = -2 * a * h;
            c = a * (h * h) + k;
        }

        return {
            enunciat: formatarEquacio2nGrau(a, b, c),
            teSolucio: false,
            solucions: []
        };
    }

    // =========================================================
    // CAS B: AMB SOLUCIÓ REAL (~80% de les vegades)
    // =========================================================
    let x1, x2;

    if (nivell === 1) {
        a = randInt(1, 3) * (Math.random() < 0.8 ? 1 : -1);
        if (randInt(1, 2) === 1) {
            const r = randInt(1, 10);
            x1 = r;
            x2 = -r;
        } else {
            x1 = 0;
            x2 = randNonZero(-10, 10);
        }
    } else if (nivell === 2) {
        a = Math.random() < 0.7 ? 1 : randNonZero(-2, 2);
        x1 = randInt(-5, 5);
        x2 = randInt(-5, 5);
    } else if (nivell === 3) {
        a = Math.random() < 0.6 ? 1 : randNonZero(-2, 2);
        x1 = randInt(-10, 10);
        x2 = randInt(-10, 10);
    } else {
        a = Math.random() < 0.5 ? 1 : randNonZero(-3, 3);
        x1 = randInt(-20, 20);
        x2 = randInt(-20, 20);
    }

    b = -a * (x1 + x2);
    c = a * (x1 * x2);

    return {
        enunciat: formatarEquacio2nGrau(a, b, c),
        teSolucio: true,
        solucions: [x1, x2]
    };
}