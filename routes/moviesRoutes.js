const express = require("express")
const router = express.Router()
const multer = require("multer")

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/")
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname)
  }
})

const upload = multer({ storage })

const moviesController = require("../controllers/moviesController")

router.get("/movies", moviesController.getMovies)

router.post("/movies", upload.single("image"), moviesController.createMovie)

router.get("/movies/:id/seats", moviesController.getSeats)

router.post("/movies/book-seats", moviesController.bookSeats)

router.delete("/movies/:id", moviesController.deleteMovie)

module.exports = router