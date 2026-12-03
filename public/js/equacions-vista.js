const NIVELL_ALUMNE = parseInt(document.getElementById('contenidor-equacions').dataset.nivell);
let equacioActual = null;
let jaResolta = false;

const formResposta = document.getElementById('form-resposta');
const inputResposta = document.getElementById('input-resposta');
const btnComprovar = document.getElementById('btn-comprovar');
const feedbackMissatge = document.getElementById('feedback-missatge');
const btnSeguent = document.getElementById('btn-seguent');

function novaEquacio() {
    PracticaTracker.nouExercici();
    equacioActual = generarEquacio(NIVELL_ALUMNE);
    jaResolta = false;

    document.getElementById('equacio-enunciat').textContent = equacioActual.enunciat;
    inputResposta.value = '';
    inputResposta.disabled = false;
    btnComprovar.disabled = false;
    feedbackMissatge.classList.add('amagat');
    btnSeguent.classList.add('amagat');
    inputResposta.focus();
}

formResposta.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (jaResolta) return;

    const respostaAlumne = parseInt(inputResposta.value);
    if (isNaN(respostaAlumne)) return;

    feedbackMissatge.classList.remove('amagat', 'correcte', 'incorrecte');

    if (respostaAlumne === equacioActual.solucio) {
        jaResolta = true;
        inputResposta.disabled = true;
        btnComprovar.disabled = true;

        feedbackMissatge.textContent = `✅ Molt bé! x = ${equacioActual.solucio}`;
        feedbackMissatge.classList.add('correcte');
        btnSeguent.classList.remove('amagat');

        await PracticaTracker.registrarEncert(feedbackMissatge);
    } else {
        feedbackMissatge.textContent = '❌ No és correcte. Torna-ho a provar!';
        feedbackMissatge.classList.add('incorrecte');
        await PracticaTracker.registrarError(feedbackMissatge);
        inputResposta.select();
    }
});

btnSeguent.addEventListener('click', novaEquacio);

// Generar la primera equació en entrar
novaEquacio();