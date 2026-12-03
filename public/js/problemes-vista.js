const contenidor = document.getElementById('contenidor-problemes');
const NIVELL_ALUMNE = parseInt(contenidor.dataset.nivell);
const COMPANYS_CLASSE = JSON.parse(contenidor.dataset.companys);

let problemaActual = null;
let jaResolt = false;

const formProblema = document.getElementById('form-problema');
const llistaPreguntes = document.getElementById('llista-preguntes');
const btnComprovar = document.getElementById('btn-comprovar');
const feedbackMissatge = document.getElementById('feedback-missatge');
const btnSeguent = document.getElementById('btn-seguent');

function nouProblema() {
    PracticaTracker.nouExercici();
    problemaActual = generarProblema(NIVELL_ALUMNE, COMPANYS_CLASSE);
    jaResolt = false;

    document.getElementById('problema-enunciat').textContent = problemaActual.enunciat;
    llistaPreguntes.innerHTML = '';

    // Creem tants inputs com preguntes tingui el problema (2 o 3)
    problemaActual.preguntes.forEach((preg, index) => {
        const fila = document.createElement('div');
        fila.className = 'fila-pregunta';
        fila.innerHTML = `
            <label for="input-r-${index}">${preg.text}</label>
            <input type="number" id="input-r-${index}" data-index="${index}" placeholder="?" required autocomplete="off">
        `;
        llistaPreguntes.appendChild(fila);
    });

    btnComprovar.disabled = false;
    feedbackMissatge.classList.add('amagat');
    btnSeguent.classList.add('amagat');

    const primerInput = document.getElementById('input-r-0');
    if (primerInput) primerInput.focus();
}

formProblema.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (jaResolt) return;

    const inputs = llistaPreguntes.querySelectorAll('input');
    let totCorrecte = true;

    inputs.forEach(input => {
        const idx = parseInt(input.dataset.index);
        const valor = parseInt(input.value);
        if (isNaN(valor) || valor !== problemaActual.preguntes[idx].solucio) {
            totCorrecte = false;
        }
    });

    feedbackMissatge.classList.remove('amagat', 'correcte', 'incorrecte');

    if (totCorrecte) {
        jaResolt = true;
        inputs.forEach(inp => inp.disabled = true);
        btnComprovar.disabled = true;

        feedbackMissatge.textContent = '✅ Perfecte! Tots els valors són correctes.';
        feedbackMissatge.classList.add('correcte');
        btnSeguent.classList.remove('amagat');

        await PracticaTracker.registrarEncert(feedbackMissatge);
    } else {
        feedbackMissatge.textContent = '❌ Revisa els càlculs! Algun dels valors no quadra.';
        feedbackMissatge.classList.add('incorrecte');
        await PracticaTracker.registrarError(feedbackMissatge);
    }
});

btnSeguent.addEventListener('click', nouProblema);

// Carregar el primer problema
nouProblema();