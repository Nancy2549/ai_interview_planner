const mongoose = require("mongoose")



async function connectToDB() {

    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000,
            connectTimeoutMS: 10000,
        })

        console.log("Connected to Database")
    }
    catch (err) {
        console.error("Database connection failed:", err.message)
        return false
    }

    return true
}

module.exports = connectToDB
