const NOMS_LLIGUES_TRACKER = {
    1: '🥉 Bronze',
    2: '🥈 Plata',
    3: '🥇 Or',
    4: '💎 Diamant'
};

const PracticaTracker = {
    haFallatActual: false,

    nouExercici() {
        this.haFallatActual = false;
    },

    async registrarError(feedbackEl) {
        // Si ja havia fallat aquest mateix exercici, no tornem a penalitzar
        if (this.haFallatActual) return;
        this.haFallatActual = true;

        const res = await fetch('/api/resultat-practica', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ encertat: false })
        });
        const data = await res.json();

        if (data.canviLliga === 'baixa') {
            feedbackEl.textContent += ` ⬇️ Has baixat a la lliga ${NOMS_LLIGUES_TRACKER[data.nouNivell]}!`;
            setTimeout(() => window.location.reload(), 2000);
        }
    },

    async registrarEncert(feedbackEl) {
        // Si l'havia fallat abans, no suma punt ni ratxa positiva
        if (this.haFallatActual) {
            feedbackEl.textContent = '✅ Correcte! (Com que hi havia un error previ, aquest exercici no suma punt).';
            return;
        }

        const res = await fetch('/api/resultat-practica', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ encertat: true })
        });
        const data = await res.json();

        if (data.canviLliga === 'puja') {
            feedbackEl.textContent = `🎉 5 seguits! Puges a la lliga ${NOMS_LLIGUES_TRACKER[data.nouNivell]}!`;
            setTimeout(() => window.location.reload(), 2000);
        } else {
            feedbackEl.textContent += ` (Ratxa: ${data.ratxaEncerts}/5)`;
        }
    }
};