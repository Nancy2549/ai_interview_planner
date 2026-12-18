require("dotenv").config()
const app = require("./src/app")
const connectToDB = require("./src/config/database")

const PORT = process.env.PORT || 3000

async function startServer() {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`)
    })

    await connectToDB()
}

startServer().catch((err) => {
    console.error("Server startup error:", err.message)
})
