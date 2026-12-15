require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const session = require('express-session');
const path = require('path');
const webRoutes = require('./routes/webRoutes');
const configurarSocket = require('./socket/lligaSocket');

// Sense aquestes variables l'app no pot funcionar de manera segura.
// Millor fallar en arrencar que acceptar sessions o logins sense secret.
for (const variable of ['SESSION_SECRET', 'PROFE_PASS']) {
    if (!process.env[variable]) {
        throw new Error(`Falta la variable d'entorn ${variable}`);
    }
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// L'app va darrere de nginx a producció. Això permet detectar HTTPS
// i obtenir la IP real per limitar intents de login.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Configurar motor de plantilles EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Capçaleres bàsiques de seguretat
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (req.secure) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});

// Middlewares
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Gestió de sessió. El mateix middleware s'aplica a Socket.io perquè
// el servidor pugui saber si un socket és del professor o d'un alumne.
const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: 'auto',
        maxAge: 12 * 60 * 60 * 1000
    }
});
app.use(sessionMiddleware);
io.engine.use(sessionMiddleware);

//middleware lligues
app.use((req, res, next) => {
    res.locals.NOMS_LLIGUES = {
        1: '🥉 Bronze',
        2: '🥈 Plata',
        3: '🥇 Or',
        4: '💎 Diamant'
    };
    next();
});

// Rutes web
app.use('/', webRoutes);

// Inicialitzar lògica en temps real de la lliga d'aula
configurarSocket(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor funcionant a http://localhost:${PORT}`);
});
