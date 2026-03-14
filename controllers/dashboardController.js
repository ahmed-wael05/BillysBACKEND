const pool = require("../db/db")

exports.getDashboardStats = async (req,res)=>{

  try{

    /* TODAY REVENUE */

    const revenue = await pool.query(`
      SELECT COALESCE(SUM(total_price),0) AS today_revenue
      FROM cafe_orders
      WHERE DATE(ordered_at)=CURRENT_DATE
    `)

    /* ACTIVE ROOMS */

    const activeRooms = await pool.query(`
      SELECT COUNT(*) AS active_rooms
      FROM sessions
      WHERE reservation_status='Checked-In'
    `)

    /* BOOKINGS TODAY */

    const bookings = await pool.query(`
      SELECT COUNT(*) AS bookings_today
      FROM sessions
      WHERE DATE(reserved_at)=CURRENT_DATE
    `)

    /* TOTAL ROOMS */

    const rooms = await pool.query(`
      SELECT COUNT(*) AS total_rooms
      FROM rooms
      WHERE is_active=true
    `)

    res.json({

      today_revenue:Number(revenue.rows[0].today_revenue),

      active_rooms:Number(activeRooms.rows[0].active_rooms),

      bookings_today:Number(bookings.rows[0].bookings_today),

      total_rooms:Number(rooms.rows[0].total_rooms)

    })

  }catch(err){

    res.status(500).json({
      error:err.message
    })

  }

}