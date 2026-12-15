const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const { requireProfe, esProfeSocket, alumneIdSocket } = require('../middleware/auth');
const webRoutes = require('../routes/webRoutes');
const alumnesController = require('../controllers/alumnesController');
const { calcularPlacesMoviment } = require('../socket/lligaSocket');

function respostaFalsa() {
    return {
        statusCode: null,
        cos: null,
        status(codi) {
            this.statusCode = codi;
            return this;
        },
        json(cos) {
            this.cos = cos;
            return this;
        }
    };
}

test('requireProfe rebutja qui no té sessió de professor', () => {
    const res = respostaFalsa();
    let haPassat = false;

    requireProfe({ session: {} }, res, () => { haPassat = true; });

    assert.equal(haPassat, false);
    assert.equal(res.statusCode, 401);
});

test('requireProfe deixa passar el professor autenticat', () => {
    const res = respostaFalsa();
    let haPassat = false;

    requireProfe({ session: { esProfe: true } }, res, () => { haPassat = true; });

    assert.equal(haPassat, true);
    assert.equal(res.statusCode, null);
});

test('les rutes API de professor responen 401 sense sessió', async (t) => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.session = {};
        next();
    });
    app.use('/', webRoutes);

    const server = app.listen(0);
    t.after(() => server.close());
    const base = `http://127.0.0.1:${server.address().port}`;

    for (const [method, path] of [
        ['GET', '/api/profe/alumnes'],
        ['POST', '/api/profe/alumnes'],
        ['DELETE', '/api/profe/alumnes/1']
    ]) {
        const res = await fetch(base + path, { method });
        assert.equal(res.status, 401, `${method} ${path}`);
    }
});

test('el login de professor no s\'obre si falta PROFE_PASS', () => {
    const anterior = process.env.PROFE_PASS;
    delete process.env.PROFE_PASS;

    try {
        const res = respostaFalsa();
        alumnesController.loginProfe(
            { ip: 'test-sense-profe-pass', body: {}, session: {} },
            res
        );
        assert.equal(res.statusCode, 401);
        assert.deepEqual(res.cos, { ok: false });
    } finally {
        if (anterior === undefined) delete process.env.PROFE_PASS;
        else process.env.PROFE_PASS = anterior;
    }
});

test('la identitat del socket ve de la sessió', () => {
    const socketProfe = { request: { session: { esProfe: true } } };
    const socketAlumne = { request: { session: { alumneId: 42 } } };
    const socketAnonim = { request: { session: {} } };

    assert.equal(esProfeSocket(socketProfe), true);
    assert.equal(esProfeSocket(socketAlumne), false);
    assert.equal(alumneIdSocket(socketAlumne), 42);
    assert.equal(alumneIdSocket(socketAnonim), null);
});

test('ningú puja des de Diamant ni baixa des de Bronze', () => {
    for (let n = 0; n <= 30; n++) {
        for (let quota = 1; quota <= 10; quota++) {
            assert.equal(calcularPlacesMoviment(4, n, quota).pugen, 0);
            assert.equal(calcularPlacesMoviment(1, n, quota).baixen, 0);

            const { pugen, baixen } = calcularPlacesMoviment(2, n, quota);
            assert.ok(pugen >= 0 && baixen >= 0);
            if (n >= 2) assert.ok(pugen + baixen < n);
        }
    }
});
