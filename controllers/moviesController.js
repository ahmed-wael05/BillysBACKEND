const pool = require("../db/db")

/* CREATE MOVIE NIGHT */

exports.createMovie = async (req,res)=>{

const { title, movie_date, total_seats, price } = req.body
const image_url = `/uploads/${req.file.filename}`
const client = await pool.connect()

try{

await client.query("BEGIN")

const movie = await client.query(
`INSERT INTO movie_nights
(title,movie_date,total_seats,price,image_url)
VALUES($1,$2,$3,$4,$5)
RETURNING movie_id`,
[title,movie_date,total_seats,price,image_url]
)

const movieId = movie.rows[0].movie_id

/* GENERATE SEATS */

const rows = ['A','B','C','D','E','F','G','H']

let seatCount = 0

for(let r=0;r<rows.length;r++){

for(let i=1;i<=5;i++){

if(seatCount >= total_seats) break

const seat = `${rows[r]}${i}`

await client.query(
`INSERT INTO movie_seats(movie_id,seat_number)
VALUES($1,$2)`,
[movieId,seat]
)

seatCount++

}

}

await client.query("COMMIT")

res.json({
message:"Movie created",
movie_id:movieId
})

}catch(err){

await client.query("ROLLBACK")

res.status(500).json({
error:err.message
})

}finally{

client.release()

}

}

/* GET MOVIES */

exports.getMovies = async (req,res)=>{

try{

const result = await pool.query(`
SELECT movie_id,title,movie_date,total_seats,price,image_url
FROM movie_nights
ORDER BY movie_date
`)

res.json(result.rows)

}catch(err){

res.status(500).json({
error:err.message
})

}

}

/* GET SEATS */

exports.getSeats = async (req,res)=>{

const { id } = req.params

try{

const result = await pool.query(
`SELECT seat_number,is_booked
FROM movie_seats
WHERE movie_id=$1
ORDER BY seat_number`,
[id]
)

res.json(result.rows)

}catch(err){

res.status(500).json({
error:err.message
})

}

}

/* BOOK SEATS */

exports.bookSeats = async (req,res)=>{

const { movie_id, seats, name, phone } = req.body

const client = await pool.connect()

try{

await client.query("BEGIN")

for(const seat of seats){

await client.query(
`UPDATE movie_seats
SET is_booked=true
WHERE movie_id=$1 AND seat_number=$2`,
[movie_id,seat]
)

}

await client.query(
`INSERT INTO movie_bookings
(movie_id,customer_name,phone,seats)
VALUES($1,$2,$3,$4)`,
[movie_id,name,phone,seats.length]
)

await client.query("COMMIT")

res.json({
message:"Seats booked"
})

}catch(err){

await client.query("ROLLBACK")

res.status(500).json({
error:err.message
})

}finally{

client.release()

}
}

exports.deleteMovie = async (req,res)=>{

const { id } = req.params

const client = await pool.connect()

try{

await client.query("BEGIN")

await client.query(
`DELETE FROM movie_seats WHERE movie_id=$1`,
[id]
)

await client.query(
`DELETE FROM movie_nights WHERE movie_id=$1`,
[id]
)

await client.query("COMMIT")

res.json({message:"Movie deleted"})

}catch(err){

await client.query("ROLLBACK")

res.status(500).json({error:err.message})

}finally{

client.release()

}

}
