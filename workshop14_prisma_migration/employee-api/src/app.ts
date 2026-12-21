import express from "express";
import routes from "./routes/index.route.js"
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", routes)

app.listen(PORT, () => {
  console.log(`Server is running on http:localhost:${PORT}`);
});
