import express from "express";
import { ObjectId } from "mongodb";
import db from "../db/connection.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { userName, password } = req.body || {};

    if (!userName || !password) {
      return res
        .status(400)
        .send({ message: "Username and password required" });
    }

    const adminsCollection = db.collection("admins");
    const usersCollection = db.collection("users");
    const clientsCollection = db.collection("clients");
    const playersCollection = db.collection("players");

    const admin = await adminsCollection.findOne({
      userName,
      password,
    });

    if (admin) {
      return res.status(200).send({
        user_type: "admin",
        user_id: admin._id?.toString() || "",
        user_name:
          admin.name ||
          admin.userName ||
          admin.username ||
          admin.email ||
          userName,
        user_email: admin.email || admin.userName || "",
      });
    }

    const player = await playersCollection.findOne({
      email: userName,
      password,
    });

    if (player) {
      let client = null;
      const rawClientId = player.clientId || player.client_id || "";
      if (rawClientId) {
        try {
          const clientObjectId = new ObjectId(rawClientId);
          client = await clientsCollection.findOne({ _id: clientObjectId });
        } catch {
          client = await clientsCollection.findOne({ _id: rawClientId });
        }
      }
      return res.status(200).send({
        user_type: "player",
        user_id: player._id?.toString() || "",
        user_name: player.name || userName,
        user_email: player.email || userName,
        client_id: player.clientId || "",
        client_name: client?.name || "",
        client_logo: client?.logo || "",
        player_uid: player.uid || "",
      });
    }

    const user = await usersCollection.findOne({
      $and: [
        {
          $or: [{ email: userName }, { userName }, { username: userName }],
        },
        { password },
      ],
    });

    if (user) {
      const role = typeof user.role === "string" ? user.role.toLowerCase() : "";
      const userType = role === "referee" ? "referee" : "client_admin";

      let client = null;
      const rawClientId = user.clientId || user.client_id || "";
      if (rawClientId) {
        try {
          const clientObjectId = new ObjectId(rawClientId);
          client = await clientsCollection.findOne({ _id: clientObjectId });
        } catch {
          client = await clientsCollection.findOne({ _id: rawClientId });
        }
      }

      return res.status(200).send({
        user_type: userType,
        user_id: user._id?.toString() || "",
        client_name: client?.name || "",
        client_logo: client.logo || client.logoUrl || client.logoImage || "",
        client_id: client?._id?.toString() || rawClientId || "",
        user_name: user.name || user.email || userName,
        user_email: user.email || userName,
      });
    }

    const client = await clientsCollection.findOne({
      $and: [
        {
          superAdminUsername: userName,
        },
        {
          superAdminPassword: password,
        },
      ],
    });

    if (client) {
      return res.status(200).send({
        user_type: "client_admin",
        user_id: client._id?.toString() || "",
        client_logo: client.logo || client.logoUrl || client.logoImage || "",
        client_name: client.name || "",
        client_id: client._id?.toString() || "",
        user_name: client.superAdminName || userName,
        user_email: client.superAdminUsername || "",
      });
    }

    return res.status(401).send({ message: "Invalid credentials" });
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Login failed" });
  }
});

router.patch("/", async (req, res) => {
  try {
    const { _id, name, password, user_type, clientId } = req.body || {};

    if (!user_type || !name) {
      return res.status(400).send({ message: "Missing required fields" });
    }

    if (user_type === "admin") {
      if (!_id) {
        return res.status(400).send({ message: "Missing user id" });
      }
      let objectId = null;
      try {
        objectId = new ObjectId(_id);
      } catch {
        return res.status(400).send({ message: "Invalid user id" });
      }
      const collection = db.collection("admins");
      const updates = { name };
      if (password) {
        updates.password = password;
      }
      const result = await collection.updateOne(
        { _id: objectId },
        { $set: updates },
      );
      return res.status(200).send(result);
    }

    if (user_type === "client_admin") {
      let userObjectId = null;
      if (_id) {
        try {
          userObjectId = new ObjectId(_id);
        } catch {
          userObjectId = null;
        }
      }

      if (userObjectId) {
        const userUpdates = { name };
        if (password) {
          userUpdates.password = password;
        }
        const usersCollection = db.collection("users");
        const userResult = await usersCollection.updateOne(
          { _id: userObjectId },
          { $set: userUpdates },
        );
        if (userResult.matchedCount > 0) {
          return res.status(200).send(userResult);
        }
      }

      const targetId = clientId || _id;
      if (!targetId) {
        return res.status(400).send({ message: "Missing user id" });
      }

      let clientObjectId = null;
      try {
        clientObjectId = new ObjectId(targetId);
      } catch {
        return res.status(400).send({ message: "Invalid user id" });
      }

      const collection = db.collection("clients");
      const updates = { superAdminName: name };
      if (password) {
        updates.superAdminPassword = password;
      }
      const result = await collection.updateOne(
        { _id: clientObjectId },
        { $set: updates },
      );
      return res.status(200).send(result);
    }

    if (user_type === "referee") {
      if (!_id) {
        return res.status(400).send({ message: "Missing user id" });
      }
      let objectId = null;
      try {
        objectId = new ObjectId(_id);
      } catch {
        return res.status(400).send({ message: "Invalid user id" });
      }
      const collection = db.collection("users");
      const updates = { name };
      if (password) {
        updates.password = password;
      }
      const result = await collection.updateOne(
        { _id: objectId },
        { $set: updates },
      );
      return res.status(200).send(result);
    }

    if (user_type === "player") {
      if (!_id) {
        return res.status(400).send({ message: "Missing user id" });
      }
      let objectId = null;
      try {
        objectId = new ObjectId(_id);
      } catch {
        return res.status(400).send({ message: "Invalid user id" });
      }
      const collection = db.collection("players");
      const updates = { name };
      if (password) {
        updates.password = password;
      }
      const result = await collection.updateOne(
        { _id: objectId },
        { $set: updates },
      );
      return res.status(200).send(result);
    }

    return res.status(400).send({ message: "Invalid user type" });
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Failed to update profile" });
  }
});

export default router;
