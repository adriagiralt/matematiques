const selectClasse = document.getElementById('select-classe');
const selectAlumne = document.getElementById('select-alumne');
const btnEntrar = document.getElementById('btn-entrar');

selectClasse.addEventListener('change', async () => {
    const classe = selectClasse.value;
    btnEntrar.disabled = true;

    if (!classe) {
        selectAlumne.innerHTML = '<option value="">-- Primer tria la classe --</option>';
        selectAlumne.disabled = true;
        return;
    }

    selectAlumne.innerHTML = '<option value="">Carregant noms...</option>';
    const res = await fetch(`/api/alumnes/${encodeURIComponent(classe)}`);
    const alumnes = await res.json();

    selectAlumne.innerHTML = '<option value="">-- Tria el teu nom --</option>';
    alumnes.forEach(alumne => {
        const option = document.createElement('option');
        option.value = alumne.id;
        option.textContent = alumne.nom;
        selectAlumne.appendChild(option);
    });
    selectAlumne.disabled = false;
});

selectAlumne.addEventListener('change', () => {
    btnEntrar.disabled = !selectAlumne.value;
});