const express = require("express");
const router = express.Router();

const controller = require("../controllers/tournamentsController");

router.post("/", controller.createTournament);

router.get("/", controller.getTournaments);


router.post("/:id/generate-bracket", controller.generateBracket);

router.get("/:id/players", controller.getTournamentPlayers);

router.get("/:id/matches", controller.getTournamentMatches);

router.delete("/:tournamentId/player/:playerId", controller.removePlayer);

router.post("/:id/join", controller.joinTournament)

router.delete("/:id", controller.deleteTournament);

module.exports = router;