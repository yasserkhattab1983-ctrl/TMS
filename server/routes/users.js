import express from "express";
import { ObjectId } from "mongodb";
import db from "../db/connection.js";

const router = express.Router();
const collectionName = "users";

router.get("/", async (req, res) => {
  try {
    const { clientId, page = "1", pageSize = "10", q = "" } = req.query;

    if (!clientId || typeof clientId !== "string") {
      return res.status(400).send({ message: "clientId is required" });
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(pageSize) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    let objectId = null;
    try {
      objectId = new ObjectId(clientId);
    } catch {
      objectId = null;
    }

    const clientFilters = [{ clientId }, { client_id: clientId }];

    if (objectId) {
      clientFilters.push({ clientId: objectId }, { client_id: objectId });
    }

    const queryFilters = [{ $or: clientFilters }];

    const normalizedQuery = typeof q === "string" ? q.trim() : "";
    if (normalizedQuery) {
      const regex = new RegExp(normalizedQuery, "i");
      queryFilters.push({
        $or: [
          { name: regex },
          { email: regex },
          { mobile: regex },
          { role: regex },
        ],
      });
    }

    const collection = db.collection(collectionName);
    const filter =
      queryFilters.length > 1 ? { $and: queryFilters } : queryFilters[0];
    const total = await collection.countDocuments(filter);
    const items = await collection
      .find(filter)
      .skip(skip)
      .limit(limitNumber)
      .toArray();

    return res.status(200).send({
      items,
      total,
      page: pageNumber,
      pageSize: limitNumber,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error fetching users" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const query = { _id: new ObjectId(req.params.id) };
    const collection = db.collection(collectionName);
    const result = await collection.findOne(query);
    if (!result) {
      return res.status(404).send({ message: "User not found" });
    }
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error fetching user" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { clientId, name, email, userName, password, mobile, role } =
      req.body || {};

    const resolvedEmail = email || userName;

    if (!clientId || !name || !resolvedEmail || !password || !mobile || !role) {
      return res.status(400).send({ message: "Missing required fields" });
    }

    let clientObjectId = null;
    try {
      clientObjectId = new ObjectId(clientId);
    } catch {
      clientObjectId = null;
    }

    const collection = db.collection(collectionName);
    const clientFilters = [{ clientId }, { client_id: clientId }];
    if (clientObjectId) {
      clientFilters.push(
        { clientId: clientObjectId },
        { client_id: clientObjectId },
      );
    }
    const uniqueFilters = [{ email: resolvedEmail }, { mobile }];
    const existing = await collection.findOne({
      $and: [{ $or: clientFilters }, { $or: uniqueFilters }],
    });

    if (existing?.email === resolvedEmail) {
      return res.status(409).send({ message: "Email already exists" });
    }

    if (existing?.mobile === mobile) {
      return res.status(409).send({ message: "Mobile number already exists" });
    }

    const newDocument = {
      clientId,
      name,
      email: resolvedEmail,
      password,
      mobile,
      role,
      createdAt: new Date(),
    };
    const result = await collection.insertOne(newDocument);
    return res.status(201).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error creating user" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { clientId, name, email, userName, password, mobile, role } =
      req.body || {};

    const resolvedEmail = email || userName;

    let userObjectId = null;
    try {
      userObjectId = new ObjectId(id);
    } catch {
      return res.status(400).send({ message: "Invalid user id" });
    }

    const updates = {
      name,
      email: resolvedEmail,
      mobile,
      role,
    };

    if (password) {
      updates.password = password;
    }

    const collection = db.collection(collectionName);
    const emailOrMobileFilters = [
      ...(resolvedEmail ? [{ email: resolvedEmail }] : []),
      ...(mobile ? [{ mobile }] : []),
    ];

    if (emailOrMobileFilters.length > 0) {
      let effectiveClientId = clientId;
      if (!effectiveClientId) {
        const current = await collection.findOne({ _id: userObjectId });
        effectiveClientId = current?.clientId || current?.client_id;
      }

      if (effectiveClientId) {
        let clientObjectId = null;
        try {
          clientObjectId = new ObjectId(effectiveClientId);
        } catch {
          clientObjectId = null;
        }

        const clientFilters = [
          { clientId: effectiveClientId },
          { client_id: effectiveClientId },
        ];
        if (clientObjectId) {
          clientFilters.push(
            { clientId: clientObjectId },
            { client_id: clientObjectId },
          );
        }

        const excludeFilters = [{ _id: id }];
        if (userObjectId) {
          excludeFilters.push({ _id: userObjectId });
        }

        const existing = await collection.findOne({
          $and: [
            { $or: clientFilters },
            { $or: emailOrMobileFilters },
            { $nor: excludeFilters },
          ],
        });

        if (existing?.email === resolvedEmail) {
          return res
            .status(409)
            .send({ message: "Email already exists for this client" });
        }

        if (existing?.mobile === mobile) {
          return res
            .status(409)
            .send({ message: "Mobile number already exists for this client" });
        }
      }
    }

    const query = { _id: userObjectId };
    const result = await collection.updateOne(query, { $set: updates });
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error updating user" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const query = { _id: new ObjectId(id) };
    const collection = db.collection(collectionName);
    const result = await collection.deleteOne(query);
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error deleting user" });
  }
});

export default router;
