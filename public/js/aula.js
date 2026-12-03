const socket = io();

const contenidor = document.getElementById('contenidor-aula');
const ALUMNE = JSON.parse(contenidor.dataset.alumne);
const COMPANYS = JSON.parse(contenidor.dataset.companys);

const NOMS_LLIGUES = {
    1: '🥉 Bronze',
    2: '🥈 Plata',
    3: '🥇 Or',
    4: '💎 Diamant'
};

const NOMS_TEMES = {
    equacions: '📐 Equacions de 1r grau',
    problemes: '🧠 Problemes de 1r grau',
    equacions2: '📈 Equacions de 2n grau'
};

let faseActual = 'esperant';
let temaActual = 'equacions';
let exerciciActual = null;
let meusPunts = 0;
let haFallatActual = false;
let ultimaPenalitzacio = 0;

// Elements DOM
const vistaEsperant = document.getElementById('vista-esperant');
const vistaJugant = document.getElementById('vista-jugant');
const vistaAcabada = document.getElementById('vista-acabada');

const rellotgeEl = document.getElementById('rellotge-alumne');
const puntsEl = document.getElementById('meus-punts');
const enunciatEl = document.getElementById('aula-enunciat');
const instruccioEl = document.getElementById('aula-instruccio');
const campsEl = document.getElementById('aula-camps');
const wrapSenseSolucio = document.getElementById('wrap-sense-solucio');
const checkSenseSolucio = document.getElementById('check-aula-sense-solucio');
const feedbackEl = document.getElementById('aula-feedback');

function formatarTemps(segons) {
    const min = Math.floor(segons / 60).toString().padStart(2, '0');
    const sec = (segons % 60).toString().padStart(2, '0');
    return `${min}:${sec}`;
}

// Ens unim a la sala només carregar la pàgina
socket.emit('alumne-unirse', ALUMNE);

// Recuperem els punts reals del servidor (per si l'alumne ha refrescat amb F5)
socket.on('sincronitzar-punts', (punts) => {
    meusPunts = punts;
    puntsEl.textContent = meusPunts;
});

// Listener per desactivar inputs si marca "No té solució real"
checkSenseSolucio.addEventListener('change', () => {
    const sense = checkSenseSolucio.checked;
    campsEl.querySelectorAll('input').forEach(inp => {
        inp.disabled = sense;
        inp.required = !sense;
        if (sense) inp.value = '';
    });
});

// Genera un nou exercici segons el tema triat pel professor
function seguentExerciciAula() {
    haFallatActual = false;
    campsEl.innerHTML = '';
    wrapSenseSolucio.classList.add('amagat');
    checkSenseSolucio.checked = false;

    if (temaActual === 'equacions') {
        exerciciActual = generarEquacio(ALUMNE.nivell);
        instruccioEl.textContent = 'Troba el valor de x:';
        enunciatEl.className = 'enunciat';
        enunciatEl.textContent = exerciciActual.enunciat;
        campsEl.innerHTML = `
            <div class="fila-pregunta">
                <label for="aula-in-0">x =</label>
                <input type="number" id="aula-in-0" placeholder="?" required autocomplete="off">
            </div>
        `;
    } else if (temaActual === 'problemes') {
        exerciciActual = generarProblema(ALUMNE.nivell, COMPANYS);
        instruccioEl.textContent = 'Resol el problema:';
        enunciatEl.className = 'enunciat-problema';
        enunciatEl.textContent = exerciciActual.enunciat;
        exerciciActual.preguntes.forEach((preg, idx) => {
            campsEl.innerHTML += `
                <div class="fila-pregunta">
                    <label for="aula-in-${idx}">${preg.text}</label>
                    <input type="number" id="aula-in-${idx}" placeholder="?" required autocomplete="off">
                </div>
            `;
        });
    } else if (temaActual === 'equacions2') {
        exerciciActual = generarEquacio2nGrau(ALUMNE.nivell);
        instruccioEl.textContent = 'Troba les dues solucions:';
        enunciatEl.className = 'enunciat';
        enunciatEl.textContent = exerciciActual.enunciat;
        campsEl.innerHTML = `
            <div class="fila-pregunta">
                <label for="aula-in-0">x₁ =</label>
                <input type="number" id="aula-in-0" placeholder="?" required autocomplete="off">
            </div>
            <div class="fila-pregunta">
                <label for="aula-in-1">x₂ =</label>
                <input type="number" id="aula-in-1" placeholder="?" required autocomplete="off">
            </div>
        `;
        wrapSenseSolucio.classList.remove('amagat');
    }

    const primer = document.getElementById('aula-in-0');
    if (primer) primer.focus();
}

// Validació del formulari en joc
document.getElementById('form-aula').addEventListener('submit', (e) => {
    e.preventDefault();
    let encertat = false;

    if (temaActual === 'equacions') {
        const val = parseInt(document.getElementById('aula-in-0').value);
        encertat = (val === exerciciActual.solucio);
    } else if (temaActual === 'problemes') {
        encertat = exerciciActual.preguntes.every((preg, idx) => {
            const val = parseInt(document.getElementById(`aula-in-${idx}`).value);
            return val === preg.solucio;
        });
    } else if (temaActual === 'equacions2') {
        if (checkSenseSolucio.checked) {
            encertat = !exerciciActual.teSolucio;
        } else if (exerciciActual.teSolucio) {
            const r1 = parseInt(document.getElementById('aula-in-0').value);
            const r2 = parseInt(document.getElementById('aula-in-1').value);
            const aOrd = [r1, r2].sort((a, b) => a - b);
            const rOrd = [...exerciciActual.solucions].sort((a, b) => a - b);
            encertat = (aOrd[0] === rOrd[0] && aOrd[1] === rOrd[1]);
        }
    }

    feedbackEl.classList.remove('amagat', 'correcte', 'incorrecte');

    if (encertat) {
        if (!haFallatActual) {
            meusPunts++;
            puntsEl.textContent = meusPunts;
            socket.emit('alumne-encert', ALUMNE.id);
            feedbackEl.textContent = '✅ +1 punt! Següent...';
        } else {
            feedbackEl.textContent = '✅ Correcte! (No suma punt per error previ). Següent...';
        }
        feedbackEl.classList.add('correcte');
        seguentExerciciAula();
    } else {
        haFallatActual = true;
        feedbackEl.textContent = '❌ Incorrecte! Resol-lo bé per passar al següent (sense punt).';
        feedbackEl.classList.add('incorrecte');
    }
});

// Escoltar canvis d'estat de la partida
socket.on('estat-actualitzat', ({ fase, tema, tempsRestant, grups }) => {
    faseActual = fase;
    temaActual = tema;
    rellotgeEl.textContent = formatarTemps(tempsRestant);

    vistaEsperant.classList.add('amagat');
    vistaJugant.classList.add('amagat');
    vistaAcabada.classList.add('amagat');

    if (fase === 'tancada') {
        window.location.href = '/perfil';
    } else if (fase === 'esperant') {
        vistaEsperant.classList.remove('amagat');
        document.getElementById('text-tema-espera').textContent = `Tema triat: ${NOMS_TEMES[tema]}`;
    } else if (fase === 'jugant') {
        vistaJugant.classList.remove('amagat');
        if (!exerciciActual) seguentExerciciAula();
    } else if (fase === 'acabada') {
        vistaAcabada.classList.remove('amagat');
        document.getElementById('resum-punts-finals').textContent = `Has aconseguit ${meusPunts} encerts!`;

        const llistaMevaLliga = grups[ALUMNE.nivell] || [];
        const jo = llistaMevaLliga.find(j => j.id === ALUMNE.id);
        const badgeEl = document.getElementById('resum-moviment-lliga');

        if (jo) {
            if (jo.resultatLliga === 'puja') {
                badgeEl.textContent = `🎉 ASCENS! Has pujat a la lliga ${NOMS_LLIGUES[jo.nouNivell]}`;
                badgeEl.className = 'feedback correcte';
            } else if (jo.resultatLliga === 'baixa') {
                badgeEl.textContent = `⬇️ DESCENS: Baixes a la lliga ${NOMS_LLIGUES[jo.nouNivell]}`;
                badgeEl.className = 'feedback incorrecte';
            } else {
                badgeEl.textContent = `🛡️ Et mantens a la lliga ${NOMS_LLIGUES[jo.nouNivell]}`;
                badgeEl.className = 'feedback';
            }
        }
    }
});

socket.on('tic-rellotge', (segons) => {
    rellotgeEl.textContent = formatarTemps(segons);
});

// =========================================================
// DETECCIÓ ANTI-TRAMPES (canvi de pestanya / pèrdua de focus)
// =========================================================
function penalitzarFuga(motiu) {
    if (faseActual !== 'jugant') return;

    // Cooldown d'1 segon per evitar que visibilitychange i blur restin 2 punts alhora
    const ara = Date.now();
    if (ara - ultimaPenalitzacio < 1000) return;
    ultimaPenalitzacio = ara;

    meusPunts = Math.max(0, meusPunts - 1);
    puntsEl.textContent = meusPunts;
    socket.emit('alumne-penalitzacio', ALUMNE.id);

    feedbackEl.classList.remove('amagat', 'correcte', 'incorrecte');
    feedbackEl.textContent = `⚠️ -1 punt! (${motiu})`;
    feedbackEl.classList.add('incorrecte');
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        penalitzarFuga('Has sortit de la pestanya');
    }
});

window.addEventListener('blur', () => {
    penalitzarFuga('La pantalla ha perdut el focus');
});