const mongoose = require("mongoose");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI).then(() => {
      console.log("Database Connected Succesfully");
    });
  } catch (error) {
    console.error("Error while DataBase Connection:", error.message);
  }
}


module.exports = connectDB;