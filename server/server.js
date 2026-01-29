import express from "express";
import cors from "cors";
import clients from "./routes/clients.js";
import auth from "./routes/auth.js";
import users from "./routes/users.js";
import players from "./routes/players.js";
import tournaments from "./routes/tournaments.js";
import admins from "./routes/admins.js";

const PORT = process.env.PORT || 5050;
const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use("/clients", clients);
app.use("/login", auth);
app.use("/users", users);
app.use("/players", players);
app.use("/tournaments", tournaments);
app.use("/admins", admins);

// start the Express server
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
