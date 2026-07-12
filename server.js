const express = require("express")
const dotenv = require("dotenv")
const connectDB = require("./config/db")
const postRoutes = require("./routes/posts")
const authRoutes = require("./routes/auth")
const cors = require("cors")

dotenv.config()
connectDB()

const app = express()
app.use(express.json())
app.use(cors())

app.use("/posts" , postRoutes)
app.use("/auth", authRoutes)

const PORT = process.env.PORT || 5000;

app.listen(PORT , () => {
    console.log(`Server running on port ${PORT}`)
})