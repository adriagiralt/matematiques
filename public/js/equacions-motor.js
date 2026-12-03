// Funció auxiliar: enter aleatori entre min i max (inclosos)
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Enter aleatori diferent de zero
function randNonZero(min, max) {
    let n = 0;
    while (n === 0) n = randInt(min, max);
    return n;
}

// Formata una llista de termes [{ coef: 3, esX: true }, { coef: -5, esX: false }] en text bonic
function formatarCostat(termes) {
    return termes.map((t, index) => {
        let signe = '';
        if (index === 0) {
            signe = t.coef < 0 ? '-' : '';
        } else {
            signe = t.coef < 0 ? ' - ' : ' + ';
        }

        const abs = Math.abs(t.coef);
        if (t.esX) {
            const num = abs === 1 ? '' : abs;
            return `${signe}${num}x`;
        } else {
            return `${signe}${abs}`;
        }
    }).join('');
}

// GENERADOR PRINCIPAL
function generarEquacio(nivell) {
    const x = randInt(-10, 10); // Solució garantida entre -10 i 10

    // NIVELL 1: ax = b
    if (nivell === 1) {
        const a = randNonZero(-9, 9);
        const b = a * x;
        return {
            enunciat: `${formatarCostat([{ coef: a, esX: true }])} = ${b}`,
            solucio: x
        };
    }

    // NIVELL 2: ax + b = cx + d
    if (nivell === 2) {
        const a = randNonZero(-8, 8);
        let c = randNonZero(-8, 8);
        while (c === a) c = randNonZero(-8, 8); // Evita 0x = 0 (infinites solucions)

        const b = randNonZero(-15, 15);
        const d = (a * x + b) - (c * x); // Calculem d perquè x sigui solució

        const esquerra = formatarCostat([{ coef: a, esX: true }, { coef: b, esX: false }]);
        const dreta = d === 0
            ? formatarCostat([{ coef: c, esX: true }])
            : formatarCostat([{ coef: c, esX: true }, { coef: d, esX: false }]);

        return {
            enunciat: `${esquerra} = ${dreta}`,
            solucio: x
        };
    }

    // NIVELL 3: Entre 3 i 5 termes per costat (varis ax i varis b barrejats)
    if (nivell === 3) {
        const crearCostat = (numTermes) => {
            const termes = [];
            let sumaX = 0;
            let sumaIndep = 0;

            for (let i = 0; i < numTermes; i++) {
                const esX = Math.random() < 0.5;
                const coef = randNonZero(-7, 7);
                termes.push({ coef, esX });
                if (esX) sumaX += coef;
                else sumaIndep += coef;
            }
            return { termes, sumaX, sumaIndep };
        };

        let esq = crearCostat(randInt(3, 5));
        let dre = crearCostat(randInt(3, 4));

        // Assegurem que les x no s'anul·lin (sumaX esquerra != sumaX dreta)
        while (esq.sumaX === dre.sumaX) {
            esq = crearCostat(randInt(3, 5));
        }

        // Ajustem l'últim terme independent de la dreta perquè l'equació quadri amb x
        const valorEsq = esq.sumaX * x + esq.sumaIndep;
        const valorDreActual = dre.sumaX * x + dre.sumaIndep;
        const ajust = valorEsq - valorDreActual;

        if (ajust !== 0) {
            dre.termes.push({ coef: ajust, esX: false });
        }

        return {
            enunciat: `${formatarCostat(esq.termes)} = ${formatarCostat(dre.termes)}`,
            solucio: x
        };
    }

    // NIVELL 4: Amb parèntesis i denominador (ex: a(bx + c) / d = ex + f)
    // Construïm de manera que la divisió sigui exacta per mantenir números nets
    const d = randInt(2, 5); // Denominador entre 2 i 5
    const a = randNonZero(-4, 4) * d; // Múltiple de d perquè en dividir quedi enter
    const b = randNonZero(-4, 4);
    const c = randNonZero(-6, 6);

    let e = randNonZero(-6, 6);
    while (e === (a / d) * b) e = randNonZero(-6, 6); // Solució única

    const valorEsquerra = (a / d) * (b * x + c);
    const f = valorEsquerra - (e * x);

    const interiorParentesi = formatarCostat([{ coef: b, esX: true }, { coef: c, esX: false }]);
    const costatDret = f === 0
        ? formatarCostat([{ coef: e, esX: true }])
        : formatarCostat([{ coef: e, esX: true }, { coef: f, esX: false }]);

    return {
        enunciat: `(${a}(${interiorParentesi})) / ${d} = ${costatDret}`,
        solucio: x
    };
}