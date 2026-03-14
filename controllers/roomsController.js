const db = require("../db/db")

/* CREATE RESERVATION */

exports.createReservation = async (req,res)=>{

  try{

    const {
      player_id = null,
      room_id,
      event_type,
      play_mode,
      start_time,
      end_time,
      source = "Admin"
    } = req.body

    const conflict = await db.query(
      `
      SELECT 1
      FROM sessions
      WHERE room_id = $1
      AND reservation_status IN ('Pending','Checked-In')
      AND (
        start_time < $3
        AND end_time > $2
      )
      `,
      [room_id,start_time,end_time]
    )

    if(conflict.rows.length > 0){
      return res.status(400).json({
        error:"Room already booked in this time slot"
      })
    }

    const result = await db.query(
      `
      INSERT INTO sessions
      (player_id, room_id, event_type, play_mode, start_time, end_time, source)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
      `,
      [player_id, room_id, event_type, play_mode, start_time, end_time, source]
    )

    res.json(result.rows[0])

  }catch(err){
    res.status(500).json(err.message)
  }

}


/* GET RESERVATIONS */

exports.getReservations = async (req,res)=>{

  try{

    const result = await db.query(`
      SELECT
      s.session_id,
      p.full_name,
      p.phone,
      r.room_name,
      s.start_time,
      s.end_time,
      s.reservation_status,
      s.event_type,
      s.play_mode
      FROM sessions s
      LEFT JOIN players p ON s.player_id = p.player_id
      LEFT JOIN rooms r ON s.room_id = r.room_id
      ORDER BY s.start_time DESC
    `)

    res.json(result.rows)

  }catch(err){
    res.status(500).json(err.message)
  }

}


/* GET ALL ROOMS */

exports.getRooms = async (req,res)=>{

  try{

    const result = await db.query(`
      SELECT room_id, room_name
      FROM rooms
      WHERE is_active = true
    `)

    res.json(result.rows)

  }catch(err){
    res.status(500).json(err.message)
  }

}


/* GET AVAILABLE ROOMS */

exports.getAvailableRooms = async (req,res)=>{
  try{
    const { start_time, end_time } = req.query

    const result = await db.query(`
      SELECT r.room_id, r.room_name
      FROM rooms r
      WHERE r.is_active = true
      AND r.room_id NOT IN (
        SELECT s.room_id
        FROM sessions s
        WHERE s.reservation_status IN ('Pending','Checked-In')
        AND (s.start_time < $2 AND s.end_time > $1)
      )
    `,[start_time,end_time])

    res.json(result.rows)

  }catch(err){
    console.log(err)
    res.status(500).json(err.message)
  }
}

/* GET RESERVATIONS */

exports.getReservations = async (req,res)=>{

  try{

   const result = await db.query(`
SELECT
s.session_id,
s.customer_name,
s.customer_phone,
r.room_name,
s.event_type,
s.start_time,
s.end_time,
s.reservation_status
FROM sessions s
JOIN rooms r ON s.room_id = r.room_id
ORDER BY s.start_time DESC
`)

    res.json(result.rows)

  }catch(err){
    res.status(500).json(err.message)
  }

}


/* GET ALL ROOMS */

exports.getRooms = async (req,res)=>{

  try{

    const result = await db.query(`
      SELECT room_id, room_name
      FROM rooms
      WHERE is_active = true
    `)

    res.json(result.rows)

  }catch(err){
    res.status(500).json(err.message)
  }

}


/* GET AVAILABLE ROOMS */

exports.getAvailableRooms = async (req,res)=>{
  try{
    const { start_time, end_time } = req.query

    const result = await db.query(`
      SELECT r.room_id, r.room_name
      FROM rooms r
      WHERE r.is_active = true
      AND r.room_id NOT IN (
        SELECT s.room_id
        FROM sessions s
        WHERE s.reservation_status IN ('Pending','Checked-In')
        AND (s.start_time < $2 AND s.end_time > $1)
      )
    `,[start_time,end_time])

    res.json(result.rows)

  }catch(err){
    console.log(err)
    res.status(500).json(err.message)
  }
}