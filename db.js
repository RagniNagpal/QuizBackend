// // db.js
// const mongoose = require("mongoose");

// const connectDB = async () => {
//   try {
//     await mongoose.connect(process.env.MONGO_URI, {
//       autoIndex: true,
//     });
//     console.log("MongoDB connected");
//   } catch (err) {
//     console.error("MongoDB connection error:", err.message);
//     // Only exit if NOT testing
//     if (process.env.NODE_ENV !== "test") {
//       process.exit(1);
//     }
//   }
// };

// module.exports = connectDB;



// db.js
const mongoose = require("mongoose");

let isConnected = false; // cache connection

const connectDB = async () => {
  if (isConnected) return; // reuse if already connected

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      autoIndex: true,
    });
    isConnected = true;
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    throw err;
  }
};

module.exports = connectDB;
