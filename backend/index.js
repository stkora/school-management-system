const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
const dotenv = require("dotenv")
const path = require("path")

dotenv.config();

const app = express()
const Routes = require("./routes/route.js")
const PORT = process.env.PORT || 5000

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
    res.status(200).json({ status: 'ok' })
})

mongoose
    .connect(process.env.MONGO_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(console.log("Connected to MongoDB"))
    .catch((err) => console.log("NOT CONNECTED TO NETWORK", err))

app.use('/', Routes);

const frontendBuild = path.resolve(__dirname, '../frontend/build')
if (require('fs').existsSync(frontendBuild)) {
    app.use(express.static(frontendBuild))
    app.get('*', (req, res) => {
        res.sendFile(path.join(frontendBuild, 'index.html'))
    })
}

app.listen(PORT, () => {
    console.log(`Server started at port no. ${PORT}`)
})