import express from "express";
import { ObjectId } from "mongodb";
import db from "../db/connection.js";

const router = express.Router();
const collectionName = "admins";

router.get("/", async (req, res) => {
  try {
    const { page = "1", pageSize = "10", q = "" } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(pageSize) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    const queryFilters = [];
    const normalizedQuery = typeof q === "string" ? q.trim() : "";
    if (normalizedQuery) {
      const regex = new RegExp(normalizedQuery, "i");
      queryFilters.push({ $or: [{ name: regex }, { email: regex }] });
    }

    const collection = db.collection(collectionName);
    const filter = queryFilters.length > 0 ? { $and: queryFilters } : {};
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
    return res.status(500).send({ message: "Error fetching admins" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const query = { _id: new ObjectId(req.params.id) };
    const collection = db.collection(collectionName);
    const result = await collection.findOne(query);
    if (!result) {
      return res.status(404).send({ message: "Admin not found" });
    }
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error fetching admin" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, userName, password } = req.body || {};

    if (!name || !userName || !password) {
      return res.status(400).send({ message: "Missing required fields" });
    }

    const collection = db.collection(collectionName);
    const existing = await collection.findOne({ userName });
    if (existing?.userName === userName) {
      return res.status(409).send({ message: "Email already exists" });
    }

    const newDocument = {
      name,
      userName,
      password,
      createdAt: new Date(),
    };
    const result = await collection.insertOne(newDocument);
    return res.status(201).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error creating admin" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, userName, password } = req.body || {};

    let adminObjectId = null;
    try {
      adminObjectId = new ObjectId(id);
    } catch {
      return res.status(400).send({ message: "Invalid admin id" });
    }

    const updates = {
      name,
      userName,
    };
    if (password) {
      updates.password = password;
    }

    const collection = db.collection(collectionName);
    if (userName) {
      const existing = await collection.findOne({
        $and: [{ userName }, { _id: { $ne: adminObjectId } }],
      });
      if (existing?.userName === userName) {
        return res.status(409).send({ message: "Email already exists" });
      }
    }

    const query = { _id: adminObjectId };
    const result = await collection.updateOne(query, { $set: updates });
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error updating admin" });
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
    return res.status(500).send({ message: "Error deleting admin" });
  }
});

export default router;
