//DNS issue solved
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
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
const port = process.env.PORT
app.use(cors())
//Default code of MongoDB
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
//Token verfication with jose-cjs
// 
const JWKS = createRemoteJWKSet(
  new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
)

//Token Verification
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
    next()
  }
  catch (error) {
    return res.status(403).json({message:"Forbidden"})
    
  }
}
  
//Default code of MongoDB
async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    //await client.connect();
    //Workflow
    // 
    // 
    //create DB collections
    const db = client.db('wanderlust')
    const destinationCollection = db.collection('destination')
    const bookingCollection = db.collection('bookings')
    
    //taking all the data from DB and sending to desntination page to Display
    app.get('/destination', async (req, res) => {
      const result = await destinationCollection.find().toArray()
      res.json(result)
    })

    //taking data from DB for DetailsPage with middleware 
    app.get('/destination/:id',verifyToken,async (req, res) => {
      const { id } = req.params
      const result = await destinationCollection.findOne({ _id: new ObjectId(id) })
      res.json(result)
    })

    //Updating data from DetailsPage and sending to DB
    app.patch('/destination/:id', async (req, res) => {
      const { id } = req.params
      const updatedData = req.body
      const result = await destinationCollection.updateOne(
        {_id:new ObjectId(id)},
        {$set:updatedData}
      )
      res.json(result)
    })  
     
    //deleting data from DB

    app.delete('/destination/:id', async (req, res) => {
      const { id } = req.params
      const result = await destinationCollection.deleteOne({ _id: new ObjectId(id) })
      res.json(result)
      
    })
    
    //Sending data to DB
    app.post('/destination', async(req, res) => {
      const destination = req.body
      const result = await destinationCollection.insertOne(destination)
      res.json(result)
    })

    //Booking Collection
    // 
    //Sending BookingPage data to DB
    app.post('/booking',verifyToken, async (req, res) => {
      const bookingData = req.body
      const result = await bookingCollection.insertOne(bookingData)
      res.json(result)
    })

    //taking Data from bookingCollection
    //
    app.get('/booking/:userId', async (req, res) => {
      const { userId } = req.params
      const result = await bookingCollection.find({userId:userId}).toArray()
      res.json(result)
    })

    //Deleting booking data from DB
    // 
    app.delete('/booking/:bookingId',verifyToken, async (req, res) => {
      const { bookingId } = req.params
      const result = await bookingCollection.deleteOne({ _id: new ObjectId(bookingId) })
      res.json(result)
    })
    
    // Send a ping to confirm a successful connection
    //await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('Server Working Perfectly')
})

app.listen(port, () => {
  console.log(`App listening on port ${port}`)
})