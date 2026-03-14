const db = require("../db/db")

// =============================
// CREATE TOURNAMENT
// =============================

exports.createTournament = async (req,res)=>{

 try{

 const {
  tournament_name,
  entry_fee,
  max_players,
  prize_pool,
  start_date,
  end_date
 } = req.body

 const result = await db.query(`
 INSERT INTO tournaments
 (tournament_name, game_id, entry_fee, max_players, prize_pool, start_date, end_date)
 VALUES ($1,1,$2,$3,$4,$5,$6)
 RETURNING *
 `,
 [
  tournament_name,
  entry_fee,
  max_players,
  prize_pool,
  start_date,
  end_date
 ])

 res.json(result.rows[0])

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to create tournament"
 })

 }

}


// =============================
// GET TOURNAMENTS
// =============================

exports.getTournaments = async (req,res)=>{

 try{

 const tournaments = await db.query(`
 SELECT
 t.*,
 COUNT(tr.player_id) AS registered_players
 FROM tournaments t
 LEFT JOIN tournament_registrations tr
 ON tr.tournament_id = t.tournament_id
 GROUP BY t.tournament_id
 ORDER BY t.start_date DESC
 `)

 res.json(tournaments.rows)

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to load tournaments"
 })

 }

}


// =============================
// JOIN TOURNAMENT (FROM WEBSITE)
// =============================

exports.joinTournament = async (req,res)=>{

 const {id} = req.params
 const {player_id} = req.body

 try{

 const exists = await db.query(`
 SELECT *
 FROM tournament_registrations
 WHERE tournament_id=$1 AND player_id=$2
 `,[id,player_id])

 if(exists.rows.length > 0){

 return res.status(400).json({
 error:"Player already registered"
 })

 }

 await db.query(`
 INSERT INTO tournament_registrations
 (tournament_id,player_id)
 VALUES ($1,$2)
 `,[id,player_id])

 res.json({
 message:"Joined tournament"
 })

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to join tournament"
 })

 }

}


// =============================
// GET PLAYERS
// =============================

exports.getTournamentPlayers = async (req,res)=>{

 const {id} = req.params

 try{

 const players = await db.query(`
 SELECT
 p.player_id,
 p.full_name,
 p.phone
 FROM tournament_registrations tr
 JOIN players p
 ON p.player_id = tr.player_id
 WHERE tr.tournament_id = $1
 `,[id])

 res.json(players.rows)

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to load players"
 })

 }

}


// =============================
// GENERATE BRACKET
// =============================

exports.generateBracket = async (req,res)=>{

 const {id} = req.params

 try{

 const players = await db.query(`
 SELECT player_id
 FROM tournament_registrations
 WHERE tournament_id=$1
 `,[id])

 if(players.rows.length < 2){

 return res.status(400).json({
 error:"Not enough players"
 })

 }

 const existing = await db.query(`
 SELECT match_id
 FROM matches
 WHERE tournament_id=$1
 `,[id])

 if(existing.rows.length > 0){

 return res.status(400).json({
 error:"Bracket already generated"
 })

 }

 let list = players.rows.map(p=>p.player_id)

 list = list.sort(()=>Math.random()-0.5)

 const matches=[]

 for(let i=0;i<list.length;i+=2){

 matches.push({
  p1:list[i],
  p2:list[i+1] || null
 })

 }

 for(let i=0;i<matches.length;i++){

 await db.query(`
 INSERT INTO matches
 (tournament_id,player_1_id,player_2_id,round,match_number)
 VALUES ($1,$2,$3,1,$4)
 `,[id,matches[i].p1,matches[i].p2,i+1])

 }

 res.json({
 message:"Bracket generated"
 })

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to generate bracket"
 })

 }

}


// =============================
// GET MATCHES
// =============================

exports.getTournamentMatches = async (req,res)=>{

 const {id} = req.params

 try{

 const matches = await db.query(`
 SELECT
 m.match_id,
 m.round,
 m.match_number,
 p1.full_name AS player1,
 p2.full_name AS player2,
 pw.full_name AS winner
 FROM matches m
 LEFT JOIN players p1 ON p1.player_id = m.player_1_id
 LEFT JOIN players p2 ON p2.player_id = m.player_2_id
 LEFT JOIN players pw ON pw.player_id = m.winner_id
 WHERE m.tournament_id=$1
 ORDER BY m.round,m.match_number
 `,[id])

 res.json(matches.rows)

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to load matches"
 })

 }

}


// =============================
// REMOVE PLAYER
// =============================

exports.removePlayer = async (req,res)=>{

 const {tournamentId,playerId} = req.params

 try{

 await db.query(`
 DELETE FROM tournament_registrations
 WHERE tournament_id=$1 AND player_id=$2
 `,[tournamentId,playerId])

 res.json({
 message:"Player removed"
 })

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to remove player"
 })

 }

}


// =============================
// DELETE TOURNAMENT
// =============================

exports.deleteTournament = async (req,res)=>{

 const {id} = req.params

 try{

 await db.query(`
 DELETE FROM matches
 WHERE tournament_id=$1
 `,[id])

 await db.query(`
 DELETE FROM tournament_registrations
 WHERE tournament_id=$1
 `,[id])

 await db.query(`
 DELETE FROM tournaments
 WHERE tournament_id=$1
 `,[id])

 res.json({
 message:"Tournament deleted"
 })

 }catch(err){

 console.log(err)

 res.status(500).json({
 error:"Failed to delete tournament"
 })

 }

}