import express from "express";
import { ObjectId } from "mongodb";
import db from "../db/connection.js";

const router = express.Router();
const collectionName = "tournaments";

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
        $or: [{ title: regex }, { location: regex }],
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
    return res.status(500).send({ message: "Error fetching tournaments" });
  }
});

router.get("/public", async (req, res) => {
  try {
    const { clientId, page = "1", pageSize = "10", q = "" } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(pageSize) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    const queryFilters = [{ published: true }];

    if (clientId && typeof clientId === "string") {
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
      queryFilters.push({ $or: clientFilters });
    }
    const normalizedQuery = typeof q === "string" ? q.trim() : "";
    if (normalizedQuery) {
      const regex = new RegExp(normalizedQuery, "i");
      queryFilters.push({ $or: [{ title: regex }, { location: regex }] });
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
    return res.status(500).send({ message: "Error fetching tournaments" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const query = { _id: new ObjectId(req.params.id) };
    const collection = db.collection(collectionName);
    const result = await collection.findOne(query);
    if (!result) {
      return res.status(404).send({ message: "Tournament not found" });
    }
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error fetching tournament" });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      clientId,
      title,
      location,
      startDate,
      endDate,
      registrationOpens,
      registrationEnds,
      prizeMoney,
      photo,
      mainRefereeName,
      mainRefereeEmail,
      mainRefereeMobile,
      tournamentDirectorName,
      tournamentDirectorEmail,
      tournamentDirectorMobile,
      generalInfo,
      gender,
      events,
      published,
      scoreSystem,
    } = req.body || {};

    if (!clientId || !title || !location) {
      return res.status(400).send({ message: "Missing required fields" });
    }

    const newDocument = {
      clientId,
      title,
      location,
      startDate,
      endDate,
      registrationOpens,
      registrationEnds,
      prizeMoney,
      photo: photo || "",
      mainRefereeName,
      mainRefereeEmail,
      mainRefereeMobile,
      tournamentDirectorName,
      tournamentDirectorEmail,
      tournamentDirectorMobile,
      generalInfo,
      gender,
      events: Array.isArray(events) ? events : [],
      published: typeof published === "boolean" ? published : false,
      scoreSystem: typeof scoreSystem === "number" ? scoreSystem : 1,
      createdAt: new Date(),
    };

    const collection = db.collection(collectionName);
    const result = await collection.insertOne(newDocument);
    return res.status(201).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error creating tournament" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      location,
      startDate,
      endDate,
      registrationOpens,
      registrationEnds,
      prizeMoney,
      photo,
      mainRefereeName,
      mainRefereeEmail,
      mainRefereeMobile,
      tournamentDirectorName,
      tournamentDirectorEmail,
      tournamentDirectorMobile,
      generalInfo,
      gender,
      events,
      published,
      courts,
      scoreSystem,
    } = req.body || {};

    const updates = {};
    const fields = {
      title,
      location,
      startDate,
      endDate,
      registrationOpens,
      registrationEnds,
      prizeMoney,
      photo,
      mainRefereeName,
      mainRefereeEmail,
      mainRefereeMobile,
      tournamentDirectorName,
      tournamentDirectorEmail,
      tournamentDirectorMobile,
      generalInfo,
      gender,
      events,
      published,
      courts,
      scoreSystem,
    };

    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        updates[key] = value;
      }
    });

    const query = { _id: new ObjectId(id) };
    const collection = db.collection(collectionName);
    const result = await collection.updateOne(query, { $set: updates });
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error updating tournament" });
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
    return res.status(500).send({ message: "Error deleting tournament" });
  }
});

export default router;
