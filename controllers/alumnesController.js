const crypto = require('crypto');
const db = require('../config/db');

// Limitació senzilla d'intents de login de professor, per IP.
// És en memòria: suficient per a una sola instància com aquesta.
const intentsLoginProfe = new Map();
const MAX_INTENTS_LOGIN = 10;
const FINESTRA_LOGIN_MS = 15 * 60 * 1000;

function contrasenyaCorrecta(password) {
    const esperada = process.env.PROFE_PASS;
    if (typeof password !== 'string' || !esperada) return false;

    const rebut = Buffer.from(password);
    const correcte = Buffer.from(esperada);
    return rebut.length === correcte.length &&
        crypto.timingSafeEqual(rebut, correcte);
}

// PANTALLA 1: Mostrar Login
exports.vistaLogin = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT DISTINCT classe FROM alumnes ORDER BY classe');
        const classes = rows.map(r => r.classe);
        res.render('login', { classes });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error carregant la pàgina d\'inici');
    }
};

// API JSON: Obtenir alumnes d'una classe (per al desplegable dinàmic)
exports.apiAlumnesPerClasse = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, nom FROM alumnes WHERE classe = ? ORDER BY nom',
            [req.params.classe]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error carregant alumnes' });
    }
};

// ACCIÓ: Processar el formulari de login i guardar sessió
exports.ferLogin = (req, res) => {
    const alumneId = Number(req.body.alumneId);
    if (!Number.isInteger(alumneId) || alumneId <= 0) return res.redirect('/');

    // Nova sessió en entrar, per evitar fixació de sessió.
    req.session.regenerate((error) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Error iniciant sessió');
        }
        req.session.alumneId = alumneId;
        res.redirect('/perfil');
    });
};

// ACCIÓ: Tancar sessió
exports.ferLogout = (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
};

// PANTALLA 2: Mostrar Perfil (llegeix dades fresques de MySQL)
exports.vistaPerfil = async (req, res) => {
    if (!req.session.alumneId) return res.redirect('/');

    try {
        const [rows] = await db.query('SELECT id, nom, classe, nivell, correctes_practica, correctes_aula FROM alumnes WHERE id = ?', [req.session.alumneId]);
        if (rows.length === 0) return res.redirect('/');

        res.render('perfil', { alumne: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error carregant el perfil');
    }
};

// PANTALLA 3: Mostrar activitat d'Equacions
exports.vistaEquacions = async (req, res) => {
    if (!req.session.alumneId) return res.redirect('/');

    try {
        const [rows] = await db.query('SELECT id, nom, classe, nivell, correctes_practica, correctes_aula FROM alumnes WHERE id = ?', [req.session.alumneId]);
        if (rows.length === 0) return res.redirect('/');

        res.render('equacions', { alumne: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error carregant l\'activitat');
    }
};

// API JSON: Sumar 1 encert de pràctica a l'alumne connectat
exports.apiSumarEncert = async (req, res) => {
    if (!req.session.alumneId) return res.status(401).json({ error: 'No autoritzat' });

    try {
        await db.query(
            'UPDATE alumnes SET correctes_practica = correctes_practica + 1 WHERE id = ?',
            [req.session.alumneId]
        );
        const [rows] = await db.query('SELECT correctes_practica FROM alumnes WHERE id = ?', [req.session.alumneId]);
        res.json({ correctes_practica: rows[0].correctes_practica });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error guardant encert' });
    }
};

// PANTALLA 4: Mostrar activitat de Problemes de 1r grau
exports.vistaProblemes = async (req, res) => {
    if (!req.session.alumneId) return res.redirect('/');

    try {
        const [rows] = await db.query('SELECT id, nom, classe, nivell, correctes_practica, correctes_aula FROM alumnes WHERE id = ?', [req.session.alumneId]);
        if (rows.length === 0) return res.redirect('/');

        const alumne = rows[0];
        // Obtenim tots els alumnes de la mateixa classe per treure noms als enunciats
        const [companys] = await db.query(
            'SELECT nom, sexe FROM alumnes WHERE classe = ?',
            [alumne.classe]
        );

        res.render('problemes', { alumne, companys });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error carregant els problemes');
    }
};

exports.vistaEquacions2 = async (req, res) => {
    if (!req.session.alumneId) return res.redirect('/');

    try {
        const [rows] = await db.query('SELECT id, nom, classe, nivell, correctes_practica, correctes_aula FROM alumnes WHERE id = ?', [req.session.alumneId]);
        if (rows.length === 0) return res.redirect('/');

        res.render('equacions2', { alumne: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error carregant les equacions de 2n grau');
    }
};

// PANTALLA PROFE: Login o Panell de control de Lliga
exports.vistaProfe = (req, res) => {
    res.render('profe', {
        autenticat: !!req.session.esProfe,
        error: null
    });
};

// ACCIÓ PROFE: Validar contrasenya del .env
exports.loginProfe = (req, res) => {
    const clau = req.ip || 'desconeguda';
    const ara = Date.now();
    const intents = (intentsLoginProfe.get(clau) || [])
        .filter((instant) => ara - instant < FINESTRA_LOGIN_MS);

    if (intents.length >= MAX_INTENTS_LOGIN) {
        intentsLoginProfe.set(clau, intents);
        return res.status(429).json({ ok: false, error: 'Massa intents. Torna-ho a provar més tard.' });
    }

    if (!contrasenyaCorrecta(req.body.password)) {
        intents.push(ara);
        intentsLoginProfe.set(clau, intents);
        return res.status(401).json({ ok: false });
    }

    intentsLoginProfe.delete(clau);
    req.session.regenerate((error) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ ok: false });
        }
        req.session.esProfe = true;
        res.json({ ok: true });
    });
};

// PANTALLA 6: Vista de la Partida d'Aula en directe
exports.vistaAula = async (req, res) => {
    if (!req.session.alumneId) return res.redirect('/');

    try {
        const [rows] = await db.query('SELECT id, nom, classe, nivell, correctes_practica, correctes_aula FROM alumnes WHERE id = ?', [req.session.alumneId]);
        if (rows.length === 0) return res.redirect('/');

        const alumne = rows[0];
        const [companys] = await db.query(
            'SELECT nom, sexe FROM alumnes WHERE classe = ?',
            [alumne.classe]
        );

        res.render('aula', { alumne, companys });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error carregant la sala d\'aula');
    }
};

// API PRÀCTICA: Gestiona ratxes d'encerts (5 -> puja) i errades (2 -> baixa)
exports.registrarResultatPractica = async (req, res) => {
    if (!req.session.alumneId) return res.status(401).json({ error: 'No autenticat' });

    const { encertat } = req.body;

    // Inicialitzem comptadors de ratxa a la sessió si no existeixen
    if (req.session.ratxaEncerts === undefined) req.session.ratxaEncerts = 0;
    if (req.session.ratxaErrors === undefined) req.session.ratxaErrors = 0;

    try {
        const [rows] = await db.query('SELECT nivell FROM alumnes WHERE id = ?', [req.session.alumneId]);
        if (rows.length === 0) return res.status(404).json({ error: 'Alumne no trobat' });

        let nivellActual = rows[0].nivell;
        let canviLliga = null; // 'puja' | 'baixa' | null

        if (encertat) {
            req.session.ratxaEncerts++;
            req.session.ratxaErrors = 0;

            // 5 exercicis seguits sense fallar -> Puja de lliga
            if (req.session.ratxaEncerts >= 5) {
                req.session.ratxaEncerts = 0;
                if (nivellActual < 4) {
                    nivellActual++;
                    canviLliga = 'puja';
                }
            }

            await db.query(
                'UPDATE alumnes SET correctes_practica = correctes_practica + 1, nivell = ? WHERE id = ?',
                [nivellActual, req.session.alumneId]
            );
        } else {
            req.session.ratxaErrors++;
            req.session.ratxaEncerts = 0;

            // 2 exercicis diferents fallats seguits -> Baixa de lliga
            if (req.session.ratxaErrors >= 2) {
                req.session.ratxaErrors = 0;
                if (nivellActual > 1) {
                    nivellActual--;
                    canviLliga = 'baixa';
                    await db.query('UPDATE alumnes SET nivell = ? WHERE id = ?', [nivellActual, req.session.alumneId]);
                }
            }
        }

        res.json({
            canviLliga,
            nouNivell: nivellActual,
            ratxaEncerts: req.session.ratxaEncerts,
            ratxaErrors: req.session.ratxaErrors
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error actualitzant pràctica' });
    }
};

// API PROFE: Llistar tots els alumnes de la BD
exports.llistarAlumnesProfe = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, nom, classe, nivell, correctes_practica, correctes_aula FROM alumnes ORDER BY classe ASC, nom ASC'
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error carregant alumnes' });
    }
};

// API PROFE: Afegir un alumne nou manualment
exports.afegirAlumneProfe = async (req, res) => {
    const nom = typeof req.body.nom === 'string' ? req.body.nom.trim() : '';
    const classe = typeof req.body.classe === 'string' ? req.body.classe.trim() : '';
    const nivell = Number(req.body.nivell);

    if (!nom || !classe || nom.length > 100 || classe.length > 100 ||
        !Number.isInteger(nivell) || nivell < 1 || nivell > 4) {
        return res.status(400).json({ error: 'Dades no vàlides' });
    }

    try {
        await db.query(
            'INSERT INTO alumnes (nom, classe, nivell) VALUES (?, ?, ?)',
            [nom, classe, nivell]
        );
        res.json({ ok: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error afegint alumne (potser ja existeix)' });
    }
};

// API PROFE: Eliminar un alumne de la BD
exports.eliminarAlumneProfe = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Id no vàlid' });
    }
    try {
        await db.query('DELETE FROM alumnes WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error eliminant alumne' });
    }
};