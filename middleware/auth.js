// Comprovacions d'autorització compartides entre HTTP i Socket.io.

function requireProfe(req, res, next) {
    if (req.session && req.session.esProfe) return next();
    return res.status(401).json({ error: 'No autoritzat' });
}

function esProfeSocket(socket) {
    return Boolean(
        socket &&
        socket.request &&
        socket.request.session &&
        socket.request.session.esProfe
    );
}

function alumneIdSocket(socket) {
    const id = socket &&
        socket.request &&
        socket.request.session &&
        socket.request.session.alumneId;
    const idNumeric = Number(id);
    return Number.isInteger(idNumeric) && idNumeric > 0 ? idNumeric : null;
}

module.exports = {
    requireProfe,
    esProfeSocket,
    alumneIdSocket
};
