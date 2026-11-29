const express = require("express")
const cors = require("cors")
const dotenv = require("dotenv")
const path = require("path")

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express()
const { db } = require("./services/firebase");
const Routes = require("./routes/route.js")
const PORT = process.env.PORT || 5000
let firebaseReady = false;

const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

app.use(cors({
    origin: allowedOrigins.length
        ? (origin, callback) => !origin || allowedOrigins.includes(origin)
            ? callback(null, true)
            : callback(new Error("Origin not allowed by CORS"))
        : true
}))

// app.use(bodyParser.json({ limit: '10mb', extended: true }))
// app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }))

app.use(express.json({ limit: '10mb' }))

app.get('/health', (req, res) => {
    res.status(firebaseReady ? 200 : 503).json({
        status: firebaseReady ? 'ok' : 'unavailable',
        database: firebaseReady ? 'firestore' : 'disconnected',
    })
})

app.use('/', Routes);

const frontendBuild = path.resolve(__dirname, '../frontend/build')
if (require('fs').existsSync(frontendBuild)) {
    app.use(express.static(frontendBuild))
    app.get('*', (req, res) => {
        res.sendFile(path.join(frontendBuild, 'index.html'))
    })
}

const start = async () => {
    await db.listCollections();
    firebaseReady = true;
    console.log("Connected to Firebase Firestore");
    app.listen(PORT, () => {
        console.log(`Server started at port no. ${PORT}`)
    })
}

start().catch((error) => {
    console.error('Failed to connect to Firebase. Check the Admin SDK credentials and project ID:', error.message);
    process.exit(1);
});