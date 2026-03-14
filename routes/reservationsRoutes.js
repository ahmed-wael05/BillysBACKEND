const express = require("express")
const router = express.Router()

const reservations = require("../controllers/reservationsController")

router.post("/", reservations.createReservation)
router.get("/", reservations.getReservations)
router.post("/checkin", reservations.checkInReservation)

module.exports = router