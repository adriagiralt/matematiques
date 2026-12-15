const express = require('express');
const router = express.Router();
const alumnesController = require('../controllers/alumnesController');
const { requireProfe } = require('../middleware/auth');

// Pàgines HTML (EJS)
router.get('/', alumnesController.vistaLogin);
router.get('/perfil', alumnesController.vistaPerfil);
router.get('/equacions', alumnesController.vistaEquacions);
router.get('/problemes', alumnesController.vistaProblemes);
router.get('/equacions2', alumnesController.vistaEquacions2);
router.get('/aula', alumnesController.vistaAula);

// Panell secret del professor
router.get('/profe', alumnesController.vistaProfe);
router.post('/profe/login', alumnesController.loginProfe);

// Accions de formulari
router.post('/login', alumnesController.ferLogin);
router.post('/logout', alumnesController.ferLogout);

// Endpoints JSON interns
router.get('/api/alumnes/:classe', alumnesController.apiAlumnesPerClasse);
router.post('/api/encert-practica', alumnesController.apiSumarEncert);
router.post('/api/resultat-practica', alumnesController.registrarResultatPractica);

router.get('/api/profe/alumnes', requireProfe, alumnesController.llistarAlumnesProfe);
router.post('/api/profe/alumnes', requireProfe, alumnesController.afegirAlumneProfe);
router.delete('/api/profe/alumnes/:id', requireProfe, alumnesController.eliminarAlumneProfe);

module.exports = router;