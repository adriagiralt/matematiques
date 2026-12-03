const NIVELL_ALUMNE = parseInt(document.getElementById('contenidor-equacions2').dataset.nivell);

let equacioActual = null;
let jaResolta = false;

const formResposta = document.getElementById('form-resposta');
const inputX1 = document.getElementById('input-x1');
const inputX2 = document.getElementById('input-x2');
const checkSenseSolucio = document.getElementById('check-sense-solucio');
const btnComprovar = document.getElementById('btn-comprovar');
const feedbackMissatge = document.getElementById('feedback-missatge');
const btnSeguent = document.getElementById('btn-seguent');

// Quan es marca "No té solució real", desactivem i netegem x1 i x2
checkSenseSolucio.addEventListener('change', () => {
    const sense = checkSenseSolucio.checked;
    inputX1.disabled = sense;
    inputX2.disabled = sense;
    inputX1.required = !sense;
    inputX2.required = !sense;
    if (sense) {
        inputX1.value = '';
        inputX2.value = '';
    } else {
        inputX1.focus();
    }
});

function novaEquacio() {
    PracticaTracker.nouExercici();
    equacioActual = generarEquacio2nGrau(NIVELL_ALUMNE);
    jaResolta = false;

    document.getElementById('equacio-enunciat').textContent = equacioActual.enunciat;

    checkSenseSolucio.checked = false;
    checkSenseSolucio.disabled = false;

    inputX1.value = '';
    inputX2.value = '';
    inputX1.disabled = false;
    inputX2.disabled = false;
    inputX1.required = true;
    inputX2.required = true;

    btnComprovar.disabled = false;
    feedbackMissatge.classList.add('amagat');
    btnSeguent.classList.add('amagat');
    inputX1.focus();
}

async function registrarEncert(missatge) {
    jaResolta = true;
    inputX1.disabled = true;
    inputX2.disabled = true;
    checkSenseSolucio.disabled = true;
    btnComprovar.disabled = true;

    feedbackMissatge.textContent = missatge;
    feedbackMissatge.classList.add('correcte');
    btnSeguent.classList.remove('amagat');

    await PracticaTracker.registrarEncert(feedbackMissatge);
}

formResposta.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (jaResolta) return;

    const marcaSenseSolucio = checkSenseSolucio.checked;
    feedbackMissatge.classList.remove('amagat', 'correcte', 'incorrecte');

    // Cas 1: L'alumne diu que NO té solució real
    if (marcaSenseSolucio) {
        if (!equacioActual.teSolucio) {
            await registrarEncert('✅ Molt ben vist! Aquesta equació no té solució real.');
        } else {
            feedbackMissatge.textContent = '❌ Sí que té solució real! Revisa el càlcul.';
            feedbackMissatge.classList.add('incorrecte');
            await PracticaTracker.registrarError(feedbackMissatge);
        }
        return;
    }

    // Cas 2: L'alumne introdueix dues solucions numèriques
    if (!equacioActual.teSolucio) {
        feedbackMissatge.textContent = '❌ Fixa\'t bé: aquesta equació no té solució real!';
        feedbackMissatge.classList.add('incorrecte');
        await PracticaTracker.registrarError(feedbackMissatge);
        return;
    }

    const r1 = parseInt(inputX1.value);
    const r2 = parseInt(inputX2.value);
    if (isNaN(r1) || isNaN(r2)) return;

    const alumneOrdenat = [r1, r2].sort((a, b) => a - b);
    const realOrdenat = [...equacioActual.solucions].sort((a, b) => a - b);

    if (alumneOrdenat[0] === realOrdenat[0] && alumneOrdenat[1] === realOrdenat[1]) {
        await registrarEncert(`✅ Molt bé! Les solucions són x₁ = ${realOrdenat[0]} i x₂ = ${realOrdenat[1]}`);
    } else {
        feedbackMissatge.textContent = '❌ Alguna de les dues solucions no és correcta. Torna-ho a provar!';
        feedbackMissatge.classList.add('incorrecte');
    }
});

btnSeguent.addEventListener('click', novaEquacio);

novaEquacio();