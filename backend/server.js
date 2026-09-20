require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");

const port = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(port, "0.0.0.0", () => {
            console.log(`Server is running on port ${port}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();