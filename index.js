//All the imports
const dotenv = require("dotenv")
dotenv.config()
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = process.env.MONGODB_URI;
const cors = require('cors')
const express = require('express');
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
const app = express()
app.use(express.json())
const port = process.env.PORT || 7000
app.use(cors())

//Default code of MongoDB
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

//Workflow
// 
// 
//create DB collections
const db = client.db('wanderlust')
const destinationCollection = db.collection('destination')
const bookingCollection = db.collection('bookings')

//Token verfication with jose-cjs
// 
const JWKS = createRemoteJWKSet(
  new URL(`${process.env.CLIENT_URL || 'http://localhost:3000'}/api/auth/jwks`)
)

//Token Verification of user
// 
const verifyToken = async(req, res, next) => {
  const authHeader = req?.headers.authorization
  if (!authHeader) {
    return res.status(401).json({message:"Unauthorized"})
  }
  const token = authHeader.split(" ")[1]
  if (!token) {
    return res.status(401).json({message:"Unauthorized"})
  }
  //JWKS
  // 
  try {
    const { payload } = await jwtVerify(token, JWKS)
    console.log(payload);
    req.user = payload;
    return next()
  }
  catch (error) {
    return res.status(403).json({message:"Forbidden"})
  }
}

//taking all the data from DB and sending to desntination page to Display
app.get('/destination', async (req, res) => {
  try {
    const result = await destinationCollection.find().toArray()
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//taking data from DB for DetailsPage with middleware 
app.get('/destination/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    const result = await destinationCollection.findOne({ _id: new ObjectId(id) })
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//Updating data from DetailsPage and sending to DB
app.patch('/destination/:id', async (req, res) => {
  try {
    const { id } = req.params
    const updatedData = req.body
    const result = await destinationCollection.updateOne(
      {_id: new ObjectId(id)},
      {$set: updatedData}
    )
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})  
  
//deleting data from DB
app.delete('/destination/:id', async (req, res) => {
  try {
    const { id } = req.params
    const result = await destinationCollection.deleteOne({ _id: new ObjectId(id) })
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//Sending data to DB
app.post('/destination', async(req, res) => {
  try {
    const destination = req.body
    const result = await destinationCollection.insertOne(destination)
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//Booking Collection
// 
//Sending BookingPage data to DB
app.post('/booking', verifyToken, async (req, res) => {
  try {
    const bookingData = req.body
    const result = await bookingCollection.insertOne(bookingData)
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//taking Data from bookingCollection
//
app.get('/booking/:userId', async (req, res) => {
  try {
    const { userId } = req.params
    const result = await bookingCollection.find({userId: userId}).toArray()
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//Deleting booking data from DB
// 
app.delete('/booking/:bookingId', verifyToken, async (req, res) => {
  try {
    const { bookingId } = req.params
    const result = await bookingCollection.deleteOne({ _id: new ObjectId(bookingId) })
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

//Taking data from DB and using for Featured Section in HomePage
// 
app.get('/featured', async (req,res) => {
  const result = await destinationCollection.find().limit(3).toArray()
  res.json(result)
})

app.get('/', (req, res) => {
  res.send('Server Working Perfectly')
})

if (process.env.NODE_ENV !== 'production') {
  app.listen(port, () => {
    console.log(`App listening on port ${port}`)
  })
}

// Export app for Vercel Serverless
module.exports = app;