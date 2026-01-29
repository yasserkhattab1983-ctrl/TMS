import express from "express";
import db from "../db/connection.js";
import { ObjectId } from "mongodb";

const router = express.Router();
const collectionName = "clients";

router.get("/", async (req, res) => {
  let collection = await db.collection(collectionName);
  let results = await collection.find({}).toArray();
  res.send(results).status(200);
});

router.get("/:id", async (req, res) => {
  let collection = await db.collection(collectionName);
  let query = { _id: new ObjectId(req.params.id) };
  let result = await collection.findOne(query);

  if (!result) res.send("Not found").status(404);
  else res.send(result).status(200);
});

router.post("/", async (req, res) => {
  try {
    let newDocument = {
      name: req.body.name,
      currency: req.body.currency,
      logo: req.body.logo,
      superAdminName: req.body.superAdminName,
      superAdminUsername: req.body.superAdminUsername,
      superAdminPassword: req.body.superAdminPassword,
      active: req.body.active || false,
    };
    let collection = await db.collection(collectionName);
    let result = await collection.insertOne(newDocument);
    res.send(result).status(204);
  } catch (err) {
    console.error(err);
    res.status(500).send(`Error creadting ${collectionName}`);
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const query = { _id: new ObjectId(req.params.id) };
    const updates = {
      $set: {
        name: req.body.name,
        currency: req.body.currency,
        logo: req.body.logo,
        superAdminName: req.body.superAdminName,
        superAdminUsername: req.body.superAdminUsername,
        active: req.body.active || false,
      },
    };

    if (req.body.superAdminPassword) {
      updates.$set.superAdminPassword = req.body.superAdminPassword;
    }

    let collection = await db.collection(collectionName);
    let result = await collection.updateOne(query, updates);
    res.send(result).status(200);
  } catch (err) {
    console.error(err);
    res.status(500).send(`Error updating ${collectionName}`);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const query = { _id: new ObjectId(req.params.id) };

    const collection = db.collection(collectionName);
    let result = await collection.deleteOne(query);

    res.send(result).status(200);
  } catch (err) {
    console.error(err);
    res.status(500).send(`Error deleting ${collectionName}`);
  }
});

export default router;
