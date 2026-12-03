function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function nomAmbArticle(alumne) {
    const nom = alumne.nom.trim();
    const inicial = nom.charAt(0).toLowerCase();
    const comencaVocal = ['a', 'e', 'i', 'o', 'u', 'à', 'è', 'é', 'í', 'ò', 'ó', 'ú', 'h'].includes(inicial);
    if (comencaVocal) return `l'${nom}`;
    return alumne.sexe === 'F' ? `la ${nom}` : `en ${nom}`;
}

function majusculaInicial(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// Tria N alumnes diferents a l'atzar de la classe
function triarCompanys(companys, quantitat) {
    const reserva = [
        { nom: 'Papitu', sexe: 'M' },
        { nom: 'Ruperta', sexe: 'F' },
        { nom: 'Filemó', sexe: 'M' }
    ];
    const llista = (companys && companys.length >= quantitat) ? companys : reserva;
    return [...llista].sort(() => Math.random() - 0.5).slice(0, quantitat);
}

// GENERADOR PRINCIPAL (4 NIVELLS)
function generarProblema(nivell, companys) {

    // =========================================================
    // NIVELL 1: 2 persones, nombres petits, SENSE dobles/triples
    // =========================================================
    if (nivell === 1) {
        const [p1, p2] = triarCompanys(companys, 2);
        const n1 = nomAmbArticle(p1), n2 = nomAmbArticle(p2);
        const N1 = majusculaInicial(n1);

        const x = randInt(4, 15);
        const diff = randInt(3, 10);
        const tipus = randInt(1, 3);

        if (tipus === 1) {
            const total = x + (x + diff);
            return {
                enunciat: `${N1} té ${diff} anys més que ${n2}. Entre tots dos sumen ${total} anys.`,
                preguntes: [
                    { text: `Anys de ${n1}:`, solucio: x + diff },
                    { text: `Anys de ${n2}:`, solucio: x }
                ]
            };
        }
        if (tipus === 2) {
            const total = x + (x + diff);
            return {
                enunciat: `${N1} té ${diff} € menys que ${n2}. Entre els dos porten ${total} €.`,
                preguntes: [
                    { text: `Euros de ${n1}:`, solucio: x },
                    { text: `Euros de ${n2}:`, solucio: x + diff }
                ]
            };
        }
        const total = x + (x + diff);
        return {
            enunciat: `${N1} ha aconseguit ${diff} cromos més que ${n2}. En total en tenen ${total}.`,
            preguntes: [
                { text: `Cromos de ${n1}:`, solucio: x + diff },
                { text: `Cromos de ${n2}:`, solucio: x }
            ]
        };
    }

    // =========================================================
    // NIVELL 2: 2 persones, nombres més grossos i AMB dobles/triples
    // =========================================================
    if (nivell === 2) {
        const [p1, p2] = triarCompanys(companys, 2);
        const n1 = nomAmbArticle(p1), n2 = nomAmbArticle(p2);
        const N1 = majusculaInicial(n1);

        const x = randInt(15, 45);
        const diff = randInt(12, 35);
        const mult = randInt(2, 3);
        const textMult = mult === 2 ? 'el doble' : 'el triple';
        const tipus = randInt(1, 3);

        if (tipus === 1) {
            const total = x + mult * x;
            return {
                enunciat: `${N1} té ${textMult} de cromos que ${n2}. Si els ajunten tots, en tenen ${total}.`,
                preguntes: [
                    { text: `Cromos de ${n1}:`, solucio: mult * x },
                    { text: `Cromos de ${n2}:`, solucio: x }
                ]
            };
        }
        if (tipus === 2) {
            const val1 = mult * x + diff;
            const total = val1 + x;
            return {
                enunciat: `${N1} ha llegit ${diff} llibres més que ${textMult} dels que ha llegit ${n2}. En total n'han llegit ${total}.`,
                preguntes: [
                    { text: `Llibres de ${n1}:`, solucio: val1 },
                    { text: `Llibres de ${n2}:`, solucio: x }
                ]
            };
        }
        const total = x + (x + diff);
        return {
            enunciat: `En una partida, ${n1} ha fet ${diff} punts més que ${n2}. Entre tots dos sumen ${total} punts.`,
            preguntes: [
                { text: `Punts de ${n1}:`, solucio: x + diff },
                { text: `Punts de ${n2}:`, solucio: x }
            ]
        };
    }

    // =========================================================
    // NIVELL 3: 3 persones, nombres petits, SENSE dobles/triples
    // =========================================================
    if (nivell === 3) {
        const [p1, p2, p3] = triarCompanys(companys, 3);
        const n1 = nomAmbArticle(p1), n2 = nomAmbArticle(p2), n3 = nomAmbArticle(p3);
        const N1 = majusculaInicial(n1), N2 = majusculaInicial(n2);

        const x = randInt(4, 14); // Valor de p3
        const d1 = randInt(2, 7);
        const d2 = randInt(2, 7);
        const tipus = randInt(1, 2);

        if (tipus === 1) {
            // p2 té d2 més que p3; p1 té d1 més que p2
            const v3 = x;
            const v2 = x + d2;
            const v1 = v2 + d1;
            const total = v1 + v2 + v3;
            return {
                enunciat: `${N1} té ${d1} anys més que ${n2}, i ${n2} en té ${d2} més que ${n3}. Entre tots tres sumen ${total} anys.`,
                preguntes: [
                    { text: `Anys de ${n1}:`, solucio: v1 },
                    { text: `Anys de ${n2}:`, solucio: v2 },
                    { text: `Anys de ${n3}:`, solucio: v3 }
                ]
            };
        }

        // p1 té d1 més que p3, i p2 té d2 menys que p3 (assegurem x > d2)
        const v3 = x + d2;
        const v1 = v3 + d1;
        const v2 = x;
        const total = v1 + v2 + v3;
        return {
            enunciat: `${N1} porta ${d1} € més que ${n3}, i ${n2} porta ${d2} € menys que ${n3}. Entre tots tres tenen ${total} €.`,
            preguntes: [
                { text: `Euros de ${n1}:`, solucio: v1 },
                { text: `Euros de ${n2}:`, solucio: v2 },
                { text: `Euros de ${n3}:`, solucio: v3 }
            ]
        };
    }

    // =========================================================
    // NIVELL 4: 3 persones, nombres més grossos i AMB dobles/triples
    // =========================================================
    const [p1, p2, p3] = triarCompanys(companys, 3);
    const n1 = nomAmbArticle(p1), n2 = nomAmbArticle(p2), n3 = nomAmbArticle(p3);
    const N1 = majusculaInicial(n1);

    const x = randInt(12, 35); // Valor de p3
    const diff = randInt(8, 25);
    const mult = randInt(2, 3);
    const textMult = mult === 2 ? 'el doble' : 'el triple';
    const tipus = randInt(1, 2);

    if (tipus === 1) {
        // p2 té el doble/triple que p3, i p1 té diff més que p2
        const v3 = x;
        const v2 = mult * x;
        const v1 = v2 + diff;
        const total = v1 + v2 + v3;
        return {
            enunciat: `${N1} té ${diff} cromos més que ${n2}, i ${n2} té ${textMult} de cromos que ${n3}. Entre tots tres en tenen ${total}.`,
            preguntes: [
                { text: `Cromos de ${n1}:`, solucio: v1 },
                { text: `Cromos de ${n2}:`, solucio: v2 },
                { text: `Cromos de ${n3}:`, solucio: v3 }
            ]
        };
    }

    // p1 té el doble que p3, i p2 té el triple que p3
    const v3 = x;
    const v1 = 2 * x;
    const v2 = 3 * x;
    const total = v1 + v2 + v3;
    return {
        enunciat: `En una cursa de punts, ${n1} ha fet el doble de punts que ${n3}, i ${n2} n'ha fet el triple que ${n3}. En total han aconseguit ${total} punts.`,
        preguntes: [
            { text: `Punts de ${n1}:`, solucio: v1 },
            { text: `Punts de ${n2}:`, solucio: v2 },
            { text: `Punts de ${n3}:`, solucio: v3 }
        ]
    };
}