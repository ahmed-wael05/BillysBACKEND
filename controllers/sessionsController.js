const db = require("../db/db")

/* START SESSION */

exports.startSession = async (req,res)=>{

  try{

    let { room_id, duration, event_type, play_mode } = req.body

    if(event_type === "Event"){
      play_mode = null
    }

    const start = new Date()
    const end = new Date(start.getTime() + duration * 60 * 60 * 1000)

    const result = await db.query(`
      INSERT INTO sessions
      (
        room_id,
        event_type,
        play_mode,
        reservation_status,
        start_time,
        end_time,
        actual_start,
        source
      )
      VALUES ($1,$2,$3,'Checked-In',$4::timestamp,$5::timestamp,$4::timestamp,'Admin')
      RETURNING *
    `,
    [
      room_id,
      event_type,
      play_mode,
      start,
      end
    ])

    /* SOCKET UPDATE */

    const io = req.app.get("io")
    io.emit("dashboard_update")

    res.json(result.rows[0])

  }catch(err){

    console.log("START SESSION ERROR:",err)

    res.status(500).json(err.message)

  }

}


/* CHECK IN */

exports.checkIn = async (req,res)=>{

  try{

    const { session_id } = req.body

    const result = await db.query(`
      UPDATE sessions
      SET
      reservation_status = 'Checked-In',
      actual_start = NOW()
      WHERE session_id = $1
      RETURNING *
    `,
    [session_id])

    /* SOCKET UPDATE */

    const io = req.app.get("io")
    io.emit("dashboard_update")

    res.json(result.rows[0])

  }catch(err){
    res.status(500).json(err.message)
  }

}


/* EXTEND SESSION */

exports.extendSession = async (req,res)=>{

  try{

    const { session_id, extra_hours } = req.body

    const result = await db.query(`
      UPDATE sessions
      SET end_time = end_time + ($2 * interval '1 hour')
      WHERE session_id = $1
      RETURNING *
    `,
    [
      session_id,
      extra_hours
    ])

    /* SOCKET UPDATE */

    const io = req.app.get("io")
    io.emit("dashboard_update")

    res.json(result.rows[0])

  }catch(err){

    console.log("EXTEND SESSION ERROR:",err)

    res.status(500).json(err.message)

  }

}


/* SESSION SUMMARY */

exports.getSummary = async (req,res)=>{

  try{

    const { session_id } = req.params

    const result = await db.query(`
      SELECT
      s.session_id,
      r.room_name,
      s.start_time,
      s.end_time,
      s.actual_start,
      EXTRACT(EPOCH FROM (NOW() - s.actual_start))/3600 AS duration_hours,
      r.hourly_rate * EXTRACT(EPOCH FROM (NOW() - s.actual_start))/3600 AS suggested_price
      FROM sessions s
      JOIN rooms r ON s.room_id = r.room_id
      WHERE s.session_id = $1
    `,[session_id])

    res.json(result.rows[0])

  }catch(err){

    console.log(err)
    res.status(500).json(err.message)

  }

}


/* END SESSION */

exports.endSession = async (req,res)=>{

  try{

    const { session_id } = req.body

    /* حساب سعر الجلسة */

    const priceResult = await db.query(`
      SELECT
      r.hourly_rate,
      EXTRACT(EPOCH FROM (NOW() - s.actual_start))/3600 AS hours
      FROM sessions s
      JOIN rooms r
      ON r.room_id = s.room_id
      WHERE s.session_id = $1
    `,[session_id])

    const hourly_rate = Number(priceResult.rows[0].hourly_rate)
    const hours = Number(priceResult.rows[0].hours)

    const session_price = hourly_rate * hours

    /* إنهاء الجلسة */

    const result = await db.query(`
      UPDATE sessions
      SET
      reservation_status='Completed',
      actual_end = NOW()
      WHERE session_id=$1
      RETURNING *
    `,
    [session_id])

    /* تحديث الشيفت */

    await db.query(`
      UPDATE shifts
      SET
      total_revenue = total_revenue + $1,
      rooms_served = rooms_served + 1
      WHERE status='Active'
    `,
    [session_price])

    /* SOCKET UPDATE */

    const io = req.app.get("io")
    io.emit("dashboard_update")

    res.json({
      session: result.rows[0],
      revenue: session_price
    })

  }catch(err){

    console.log("END SESSION ERROR:",err)

    res.status(500).json(err.message)

  }

}