const db = require("../db/db")

/* CREATE RESERVATION */

exports.createReservation = async (req,res)=>{

  try{

    const {
      name,
      phone,
      room_id,
      start_time,
      end_time,
      event_type,
      play_mode
    } = req.body

    if(!name || !phone){
      return res.status(400).json({
        error:"Name and phone are required"
      })
    }

    const start = new Date(start_time)
    const end = new Date(end_time)

    /* CHECK CONFLICT */

    const conflict = await db.query(`
      SELECT 1
      FROM sessions
      WHERE room_id = $1
      AND reservation_status IN ('Pending','Checked-In')
      AND start_time < $3
      AND end_time > $2
    `,[room_id,start,end])

    if(conflict.rows.length > 0){
      return res.status(400).json({
        error:"Room already booked"
      })
    }

    const result = await db.query(`
      INSERT INTO sessions
      (
        customer_name,
        customer_phone,
        room_id,
        event_type,
        play_mode,
        reservation_status,
        start_time,
        end_time,
        source
      )
      VALUES ($1,$2,$3,$4,$5,'Pending',$6,$7,'Admin')
      RETURNING *
    `,
    [
      name,
      phone,
      room_id,
      event_type,
      play_mode,
      start,
      end
    ])

    res.json(result.rows[0])

  }catch(err){

    console.log("CREATE RESERVATION ERROR:",err)

    res.status(500).json({
      error:err.message
    })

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

    console.log(err)
    res.status(500).json(err.message)

  }

}


/* CHECK IN RESERVATION */

exports.checkInReservation = async (req,res)=>{

  const { session_id } = req.body

  const result = await db.query(`
    UPDATE sessions
    SET
      reservation_status='Checked-In',
      actual_start = NOW()
    WHERE session_id=$1
    RETURNING *
  `,[session_id])

  res.json(result.rows[0])



}