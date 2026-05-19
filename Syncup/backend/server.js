require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");

const { connect: connectRedis } = require("./utils/redisClient");
const feedRoutes = require("./routes/feedRoutes");

const app = express();
const server = http.createServer(app);



const corsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());



const io = new Server(server, {
  cors: corsOptions,
});

// Make io available in routes/controllers
app.set("io", io);

// ======================
// Socket Connection
// ======================

io.on("connection", (socket) => {
  console.log(`New client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// ======================
// Routes
// ======================

app.use("/feed", feedRoutes);

// Optional test route
app.get("/", (req, res) => {
  res.send("SyncUp Backend Running Successfully 🚀");
});

// ======================
// Environment Variables
// ======================

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// ======================
// Start Server
// ======================

const startServer = async () => {
  try {
    // Redis Connection
    await connectRedis();
    console.log("Redis connected successfully.");

    // MongoDB Connection
    await mongoose.connect(MONGO_URI);

    console.log("MongoDB connected successfully.");

    // Start Express Server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();