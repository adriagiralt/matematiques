const db = require('../config/db');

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

            await db.query(
                'UPDATE alumnes SET correctes_aula = correctes_aula + ?, nivell = ? WHERE id = ?',
                [jugador.punts, nouNivell, jugador.id]
            );
        }
    }

    io.emit('estat-actualitzat', {
        fase: estatPartida.fase,
        tema: estatPartida.tema,
        tempsRestant: 0,
        grups
    });
}

module.exports = function configurarSocket(io) {
    io.on('connection', (socket) => {
        socket.emit('estat-actualitzat', {
            fase: estatPartida.fase,
            tema: estatPartida.tema,
            tempsRestant: estatPartida.tempsRestant,
            grups: obtenirClassificacions()
        });

        // --- ACCIONS DEL PROFESSOR ---
        socket.on('profe-obrir-sala', ({ tema, minuts }) => {
            clearInterval(intervalRellotge);
            const jugadorsActuals = estatPartida.fase === 'esperant' ? estatPartida.jugadors : {};

            estatPartida = {
                fase: 'esperant',
                tema,
                duradaSegons: parseInt(minuts) * 60,
                tempsRestant: parseInt(minuts) * 60,
                jugadors: jugadorsActuals
            };
            io.emit('estat-actualitzat', {
                fase: estatPartida.fase,
                tema: estatPartida.tema,
                tempsRestant: estatPartida.tempsRestant,
                grups: obtenirClassificacions()
            });
        });

        socket.on('profe-comencar', () => {
            if (estatPartida.fase !== 'esperant') return;
            estatPartida.fase = 'jugant';

            io.emit('estat-actualitzat', {
                fase: estatPartida.fase,
                tema: estatPartida.tema,
                tempsRestant: estatPartida.tempsRestant,
                grups: obtenirClassificacions()
            });

            intervalRellotge = setInterval(() => {
                estatPartida.tempsRestant--;
                io.emit('tic-rellotge', estatPartida.tempsRestant);

                if (estatPartida.tempsRestant <= 0) {
                    finalitzarPartida(io);
                }
            }, 1000);
        });

        socket.on('profe-tancar', () => {
            clearInterval(intervalRellotge);
            estatPartida.fase = 'tancada';
            estatPartida.jugadors = {};
            io.emit('estat-actualitzat', {
                fase: 'tancada',
                tema: estatPartida.tema,
                tempsRestant: 0,
                grups: obtenirClassificacions()
            });
        });

        // --- ACCIONS DELS ALUMNES ---
        socket.on('alumne-unirse', (alumne) => {
            if (estatPartida.fase !== 'esperant' && estatPartida.fase !== 'jugant') return;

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

            io.emit('estat-actualitzat', {
                fase: estatPartida.fase,
                tema: estatPartida.tema,
                tempsRestant: estatPartida.tempsRestant,
                grups: obtenirClassificacions()
            });
        });

        socket.on('alumne-encert', (alumneId) => {
            if (estatPartida.fase !== 'jugant') return;
            const jugador = estatPartida.jugadors[alumneId];
            if (!jugador) return;

            jugador.punts++;
            jugador.ultimEncert = Date.now();
            io.emit('marcador-actualitzat', obtenirClassificacions());
        });

        socket.on('alumne-penalitzacio', (alumneId) => {
            if (estatPartida.fase !== 'jugant') return;
            const jugador = estatPartida.jugadors[alumneId];
            if (!jugador) return;

            jugador.punts = Math.max(0, jugador.punts - 1);
            io.emit('marcador-actualitzat', obtenirClassificacions());
        });

        socket.on('disconnect', () => {
            if (estatPartida.fase === 'jugant' && socket.alumneId) {
                const jugador = estatPartida.jugadors[socket.alumneId];
                if (jugador) {
                    jugador.punts = Math.max(0, jugador.punts - 1);
                    io.emit('marcador-actualitzat', obtenirClassificacions());
                }
            }
        });
    });
};