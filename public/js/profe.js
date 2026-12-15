const socket = io();

const NOMS_LLIGUES_PROFE = {
    1: '🥉 Bronze',
    2: '🥈 Plata',
    3: '🥇 Or',
    4: '💎 Diamant'
};

// Elements DOM
const panellLogin = document.getElementById('panell-login-profe');
const panellControl = document.getElementById('panell-control-profe');
const formLogin = document.getElementById('form-login-profe');
const errorLogin = document.getElementById('error-login-profe');

// Pestanyes
const tabBtnPartida = document.getElementById('tab-btn-partida');
const tabBtnAlumnes = document.getElementById('tab-btn-alumnes');
const tabContingutPartida = document.getElementById('tab-contingut-partida');
const tabContingutAlumnes = document.getElementById('tab-contingut-alumnes');

const selectTema = document.getElementById('select-tema');
const selectMinuts = document.getElementById('select-minuts');
const rellotgeEl = document.getElementById('rellotge-profe');

const btnObrir = document.getElementById('btn-obrir-sala');
const btnComencar = document.getElementById('btn-comencar-partida');
const btnTancar = document.getElementById('btn-tancar-partida');

const formAfegirAlumne = document.getElementById('form-afegir-alumne');
const taulaAlumnesEl = document.getElementById('taula-alumnes-profe');

// Canvi de pestanyes conservant el mida compacta dels botons
function activarPestanya(pestanya) {
    if (pestanya === 'partida') {
        tabContingutPartida.classList.remove('amagat');
        tabContingutAlumnes.classList.add('amagat');
        tabBtnPartida.style.background = '#2563eb';
        tabBtnPartida.style.color = 'white';
        tabBtnAlumnes.style.background = '#cbd5e1';
        tabBtnAlumnes.style.color = '#1e293b';
    } else {
        tabContingutPartida.classList.add('amagat');
        tabContingutAlumnes.classList.remove('amagat');
        tabBtnAlumnes.style.background = '#2563eb';
        tabBtnAlumnes.style.color = 'white';
        tabBtnPartida.style.background = '#cbd5e1';
        tabBtnPartida.style.color = '#1e293b';
        carregarAlumnesBD();
    }
}

tabBtnPartida.addEventListener('click', () => activarPestanya('partida'));
tabBtnAlumnes.addEventListener('click', () => activarPestanya('alumnes'));

// Carrega la llista d'alumnes de la BD.
// Els noms i classes es posen amb textContent, mai amb innerHTML,
// perquè un nom amb HTML no pugui executar codi al navegador.
async function carregarAlumnesBD() {
    const res = await fetch('/api/profe/alumnes');
    if (!res.ok) return;
    const alumnes = await res.json();

    taulaAlumnesEl.replaceChildren();
    alumnes.forEach(a => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid #e2e8f0';

        for (const valor of [a.nom, a.classe, NOMS_LLIGUES_PROFE[a.nivell] || a.nivell]) {
            const td = document.createElement('td');
            td.style.padding = '0.6rem';
            td.textContent = valor;
            tr.appendChild(td);
        }

        const tdAccio = document.createElement('td');
        tdAccio.style.padding = '0.6rem';
        const boto = document.createElement('button');
        boto.type = 'button';
        boto.textContent = '🗑️ Eliminar';
        boto.style.cssText = 'width:auto;background:#dc2626;color:white;padding:0.3rem 0.6rem;font-size:0.85rem;';
        boto.addEventListener('click', () => eliminarAlumne(a.id, a.nom));
        tdAccio.appendChild(boto);
        tr.appendChild(tdAccio);

        taulaAlumnesEl.appendChild(tr);
    });
}

// Afegir alumne nou
formAfegirAlumne.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nom = document.getElementById('nou-alumne-nom').value;
    const classe = document.getElementById('nou-alumne-classe').value;
    const nivell = document.getElementById('nou-alumne-nivell').value;

    const res = await fetch('/api/profe/alumnes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom, classe, nivell })
    });

    if (res.ok) {
        formAfegirAlumne.reset();
        carregarAlumnesBD();
    } else {
        alert('No s\'ha pogut afegir l\'alumne.');
    }
});

// Eliminar alumne
async function eliminarAlumne(id, nom) {
    if (!confirm(`Segur que vols eliminar l'alumne "${nom}" de la base de dades?`)) return;

    const res = await fetch(`/api/profe/alumnes/${id}`, { method: 'DELETE' });
    if (res.ok) {
        carregarAlumnesBD();
    } else {
        alert('Error eliminant l\'alumne.');
    }
}

// Login amb contrasenya de professor
formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('pass-profe').value;

    const res = await fetch('/profe/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
    });
    const data = await res.json();

    if (data.ok) {
        panellLogin.classList.add('amagat');
        panellControl.classList.remove('amagat');
        // El socket es va connectar abans del login i encara no té la
        // sessió de professor. El reconnectem perquè el servidor el
        // reconegui com a professor.
        socket.disconnect();
        socket.connect();
    } else {
        errorLogin.textContent = data.error || 'Contrasenya incorrecta';
        errorLogin.classList.remove('amagat');
    }
});

// Botons de control de la partida
btnObrir.addEventListener('click', () => {
    socket.emit('profe-obrir-sala', {
        tema: selectTema.value,
        minuts: selectMinuts.value
    });
});

btnComencar.addEventListener('click', () => {
    socket.emit('profe-comencar');
});

btnTancar.addEventListener('click', () => {
    socket.emit('profe-tancar');
});

// Formatar segons a MM:SS
function formatarTemps(segons) {
    const min = Math.floor(segons / 60).toString().padStart(2, '0');
    const sec = (segons % 60).toString().padStart(2, '0');
    return `${min}:${sec}`;
}

// Dibuixar les 4 columnes de les lligues amb el teu estil original
function renderitzarLligues(grups) {
    for (let nivell = 1; nivell <= 4; nivell++) {
        const ul = document.getElementById(`llista-lliga-${nivell}`);
        const comptador = document.getElementById(`comptador-lliga-${nivell}`);
        const jugadors = grups[nivell] || [];

        comptador.textContent = jugadors.length;
        ul.innerHTML = '';

        if (jugadors.length === 0) {
            ul.innerHTML = '<li class="buit">Cap alumne encara</li>';
            continue;
        }

        jugadors.forEach((j, index) => {
            const li = document.createElement('li');
            li.className = 'fila-jugador';

            let icona = '➖';
            if (j.estatPosicio === 'puja') icona = '⬆️';
            else if (j.estatPosicio === 'baixa') icona = '⬇️';

            const nomEl = document.createElement('span');
            nomEl.textContent = `${index + 1}. ${icona} ${j.nom}`;
            const puntsEl = document.createElement('span');
            puntsEl.className = 'punts-jugador';
            puntsEl.textContent = j.punts;
            li.append(nomEl, puntsEl);
            ul.appendChild(li);
        });
    }
}

// Escoltar actualitzacions del servidor
socket.on('estat-actualitzat', ({ fase, tema, tempsRestant, grups }) => {
    selectTema.value = tema;
    rellotgeEl.textContent = formatarTemps(tempsRestant);
    renderitzarLligues(grups);

    btnComencar.disabled = (fase !== 'esperant');
    btnTancar.disabled = (fase === 'tancada');
});

socket.on('marcador-actualitzat', (grups) => {
    renderitzarLligues(grups);
});

socket.on('tic-rellotge', (segons) => {
    rellotgeEl.textContent = formatarTemps(segons);
});
// Si la sessió de professor ja existia en carregar la pàgina,
// mostrem directament el panell.
if (document.body.dataset.autenticat === 'true') {
    panellLogin.classList.add('amagat');
    panellControl.classList.remove('amagat');
}
