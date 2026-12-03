require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const session = require('express-session');
const path = require('path');
const webRoutes = require('./routes/webRoutes');
const configurarSocket = require('./socket/lligaSocket');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Configurar motor de plantilles EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Gestió de sessió
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));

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