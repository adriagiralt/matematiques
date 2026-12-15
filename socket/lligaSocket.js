const db = require('../config/db');
const { esProfeSocket, alumneIdSocket } = require('../middleware/auth');

const TEMES_VALIDS = new Set(['equacions', 'problemes', 'equacions2']);

// Estat en memòria de la partida d'aula
let estatPartida = {
    fase: 'tancada', // 'tancada' | 'esperant' | 'jugant' | 'acabada'
    tema: 'equacions',
    duradaSegons: 180,
    tempsRestant: 0,
    jugadors: {}
};

let intervalRellotge = null;

// Calcula quants pugen i baixen a una divisió segons la seva mida (n) i la quota ideal
function calcularPlacesMoviment(nivell, n, quota) {
    if (n <= 1) return { pugen: 0, baixen: 0 };

    let pugen = n >= 4 ? 2 : 1;
    let baixen = n >= 4 ? 2 : 1;
    const excedent = n - quota;

    if (excedent > 0) {
        if (nivell === 1) {
            pugen = Math.max(pugen, excedent);
            baixen = 0;
        } else if (nivell === 4) {
            pugen = 0;
            baixen = Math.max(baixen, excedent);
        } else {
            // Plata i Or: reparteixen el seu propi excedent entre pujar i baixar
            pugen = Math.max(pugen, 2 + Math.ceil(excedent / 2));
            baixen = Math.max(baixen, 2 + Math.floor(excedent / 2));
        }
    }

    if (nivell === 4) pugen = 0;
    if (nivell === 1) baixen = 0;

    // Garantim que com a mínim 1 jugador es mantingui a la divisió si n >= 2
    while (pugen + baixen >= n && (pugen > 0 || baixen > 0)) {
        if (baixen > pugen && baixen > 0) baixen--;
        else if (pugen > 0) pugen--;
        else baixen--;
    }

    return { pugen, baixen };
}

// Agrupa, ordena i marca les posicions d'ascens/descens en temps real
function obtenirClassificacions() {
    const grups = { 1: [], 2: [], 3: [], 4: [] };
    const tots = Object.values(estatPartida.jugadors);
    const quota = Math.max(1, Math.ceil(tots.length / 4));

    tots.forEach(j => {
        if (grups[j.nivell]) {
            grups[j.nivell].push(j);
        }
    });

    for (let nivell = 1; nivell <= 4; nivell++) {
        const llista = grups[nivell];
        llista.sort((a, b) => {
            if (b.punts !== a.punts) return b.punts - a.punts;
            return (a.ultimEncert || 0) - (b.ultimEncert || 0);
        });

        const { pugen, baixen } = calcularPlacesMoviment(nivell, llista.length, quota);

        llista.forEach((jugador, i) => {
            if (i < pugen) {
                jugador.estatPosicio = 'puja';
            } else if (i >= llista.length - baixen) {
                jugador.estatPosicio = 'baixa';
            } else {
                jugador.estatPosicio = 'es mante';
            }
        });
    }

    return grups;
}

// Finalitza la partida, desa encerts a MySQL i aplica els ascensos/descensos calculats
async function finalitzarPartida(io) {
    clearInterval(intervalRellotge);
    estatPartida.fase = 'acabada';
    estatPartida.tempsRestant = 0;

    const grups = obtenirClassificacions();

    for (let nivell = 1; nivell <= 4; nivell++) {
        for (const jugador of grups[nivell]) {
            let nouNivell = jugador.nivell;

            if (jugador.estatPosicio === 'puja' && jugador.nivell < 4) {
                nouNivell = jugador.nivell + 1;
            } else if (jugador.estatPosicio === 'baixa' && jugador.nivell > 1) {
                nouNivell = jugador.nivell - 1;
            }

            jugador.nouNivell = nouNivell;
            jugador.resultatLliga = jugador.estatPosicio;

            try {
                await db.query(
                    'UPDATE alumnes SET correctes_aula = correctes_aula + ?, nivell = ? WHERE id = ?',
                    [jugador.punts, nouNivell, jugador.id]
                );
            } catch (error) {
                console.error('Error desant el resultat d\'un alumne', error);
            }
        }
    }

    io.to('autenticats').emit('estat-actualitzat', {
        fase: estatPartida.fase,
        tema: estatPartida.tema,
        tempsRestant: 0,
        grups
    });
}

function configurarSocket(io) {
    io.on('connection', (socket) => {
        const autenticat = esProfeSocket(socket) || alumneIdSocket(socket);
        if (autenticat) socket.join('autenticats');

        socket.emit('estat-actualitzat', {
            fase: estatPartida.fase,
            tema: estatPartida.tema,
            tempsRestant: estatPartida.tempsRestant,
            grups: autenticat ? obtenirClassificacions() : { 1: [], 2: [], 3: [], 4: [] }
        });

        // --- ACCIONS DEL PROFESSOR ---
        socket.on('profe-obrir-sala', (dades = {}) => {
            if (!esProfeSocket(socket)) return;

            const tema = dades.tema;
            const minuts = Number(dades.minuts);
            if (!TEMES_VALIDS.has(tema) || !Number.isInteger(minuts) || minuts < 1 || minuts > 30) return;

            clearInterval(intervalRellotge);
            const jugadorsActuals = estatPartida.fase === 'esperant' ? estatPartida.jugadors : {};

            estatPartida = {
                fase: 'esperant',
                tema,
                duradaSegons: minuts * 60,
                tempsRestant: minuts * 60,
                jugadors: jugadorsActuals
            };
            io.to('autenticats').emit('estat-actualitzat', {
                fase: estatPartida.fase,
                tema: estatPartida.tema,
                tempsRestant: estatPartida.tempsRestant,
                grups: obtenirClassificacions()
            });
        });

        socket.on('profe-comencar', () => {
            if (!esProfeSocket(socket)) return;
            if (estatPartida.fase !== 'esperant') return;
            estatPartida.fase = 'jugant';

            io.to('autenticats').emit('estat-actualitzat', {
                fase: estatPartida.fase,
                tema: estatPartida.tema,
                tempsRestant: estatPartida.tempsRestant,
                grups: obtenirClassificacions()
            });

            intervalRellotge = setInterval(() => {
                estatPartida.tempsRestant--;
                io.to('autenticats').emit('tic-rellotge', estatPartida.tempsRestant);

                if (estatPartida.tempsRestant <= 0) {
                    finalitzarPartida(io);
                }
            }, 1000);
        });

        socket.on('profe-tancar', () => {
            if (!esProfeSocket(socket)) return;
            clearInterval(intervalRellotge);
            estatPartida.fase = 'tancada';
            estatPartida.jugadors = {};
            io.to('autenticats').emit('estat-actualitzat', {
                fase: 'tancada',
                tema: estatPartida.tema,
                tempsRestant: 0,
                grups: obtenirClassificacions()
            });
        });

        // --- ACCIONS DELS ALUMNES ---
        // La identitat ve de la sessió del servidor, mai de les dades
        // que envia el navegador.
        socket.on('alumne-unirse', async () => {
            if (estatPartida.fase !== 'esperant' && estatPartida.fase !== 'jugant') return;

            const alumneId = alumneIdSocket(socket);
            if (!alumneId) return;

            try {
                const [rows] = await db.query(
                    'SELECT id, nom, classe, nivell FROM alumnes WHERE id = ?',
                    [alumneId]
                );
                if (rows.length === 0) return;

                const alumne = rows[0];
                socket.alumneId = alumne.id;

                if (!estatPartida.jugadors[alumne.id]) {
                    estatPartida.jugadors[alumne.id] = {
                        id: alumne.id,
                        nom: alumne.nom,
                        classe: alumne.classe,
                        nivell: alumne.nivell,
                        punts: 0,
                        ultimEncert: Date.now(),
                        nouNivell: alumne.nivell,
                        resultatLliga: 'es mante'
                    };
                }

                socket.emit('sincronitzar-punts', estatPartida.jugadors[alumne.id].punts);
                io.to('autenticats').emit('estat-actualitzat', {
                    fase: estatPartida.fase,
                    tema: estatPartida.tema,
                    tempsRestant: estatPartida.tempsRestant,
                    grups: obtenirClassificacions()
                });
            } catch (error) {
                console.error('Error unint l\'alumne a la partida', error);
            }
        });

        socket.on('alumne-encert', () => {
            if (estatPartida.fase !== 'jugant' || !socket.alumneId) return;
            const jugador = estatPartida.jugadors[socket.alumneId];
            if (!jugador) return;

            jugador.punts++;
            jugador.ultimEncert = Date.now();
            io.to('autenticats').emit('marcador-actualitzat', obtenirClassificacions());
        });

        socket.on('alumne-penalitzacio', () => {
            if (estatPartida.fase !== 'jugant' || !socket.alumneId) return;
            const jugador = estatPartida.jugadors[socket.alumneId];
            if (!jugador) return;

            jugador.punts = Math.max(0, jugador.punts - 1);
            io.to('autenticats').emit('marcador-actualitzat', obtenirClassificacions());
        });

        socket.on('disconnect', () => {
            if (estatPartida.fase === 'jugant' && socket.alumneId) {
                const jugador = estatPartida.jugadors[socket.alumneId];
                if (jugador) {
                    jugador.punts = Math.max(0, jugador.punts - 1);
                    io.to('autenticats').emit('marcador-actualitzat', obtenirClassificacions());
                }
            }
        });
    });
};

configurarSocket.calcularPlacesMoviment = calcularPlacesMoviment;
module.exports = configurarSocket;
