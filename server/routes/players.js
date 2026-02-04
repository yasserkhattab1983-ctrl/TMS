import express from "express";
import { ObjectId } from "mongodb";
import db from "../db/connection.js";

const router = express.Router();
const collectionName = "players";

router.get("/", async (req, res) => {
  try {
    const {
      clientId,
      page = "1",
      pageSize = "10",
      q = "",
      gender = "",
    } = req.query;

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
    const isNumericQuery = normalizedQuery && /^[0-9]+$/.test(normalizedQuery);
    if (normalizedQuery) {
      if (isNumericQuery) {
        const numericUid = Number(normalizedQuery);
        queryFilters.push({
          $or: [
            { uid: numericUid },
            { uid: normalizedQuery },
            { mobile: normalizedQuery },
          ],
        });
      } else {
        const regex = new RegExp(normalizedQuery, "i");
        queryFilters.push({
          $or: [
            { name: regex },
            { firstName: regex },
            { lastName: regex },
            { email: regex },
          ],
        });
      }
    }

    const normalizedGender =
      typeof gender === "string" ? gender.trim().toLowerCase() : "";
    if (normalizedGender) {
      queryFilters.push({
        $or: [
          { gender: normalizedGender },
          ...(normalizedGender === "m" ? [{ gender: "male" }] : []),
          ...(normalizedGender === "f" ? [{ gender: "female" }] : []),
          ...(normalizedGender === "male" ? [{ gender: "m" }] : []),
          ...(normalizedGender === "female" ? [{ gender: "f" }] : []),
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
    return res.status(500).send({ message: "Error fetching players" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const query = { _id: new ObjectId(req.params.id) };
    const collection = db.collection(collectionName);
    const result = await collection.findOne(query);
    if (!result) {
      return res.status(404).send({ message: "Player not found" });
    }
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error fetching player" });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      clientId,
      name,
      mobile,
      dob,
      gender,
      email,
      password,
      photo,
      idDocument,
      points,
      active,
    } = req.body || {};

    if (
      !clientId ||
      !name ||
      !mobile ||
      !dob ||
      !gender ||
      !email ||
      !password
    ) {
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
    const uniqueFilters = [{ email }, { mobile }];
    const existing = await collection.findOne({
      $and: [{ $or: clientFilters }, { $or: uniqueFilters }],
    });

    if (existing?.email === email) {
      return res.status(409).send({ message: "Email already exists" });
    }

    if (existing?.mobile === mobile) {
      return res.status(409).send({ message: "Mobile number already exists" });
    }

    const uidCursor = await collection
      .aggregate([
        { $match: { $or: clientFilters } },
        {
          $addFields: {
            uidNumber: {
              $convert: {
                input: "$uid",
                to: "int",
                onError: null,
                onNull: null,
              },
            },
          },
        },
        { $sort: { uidNumber: -1 } },
        { $limit: 1 },
      ])
      .toArray();

    const maxUidNumber = uidCursor?.[0]?.uidNumber;
    const nextUid = Number.isInteger(maxUidNumber) ? maxUidNumber + 1 : 100000;

    const newDocument = {
      clientId,
      name,
      mobile,
      dob,
      gender,
      email,
      password,
      photo: photo || "",
      idDocument: idDocument || "",
      points: typeof points === "number" ? points : null,
      createdAt: new Date(),
      uid: nextUid,
      active: active || false,
    };
    const result = await collection.insertOne(newDocument);
    return res.status(201).send({ uid: nextUid, ...result });
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error creating player" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      clientId,
      name,
      mobile,
      dob,
      gender,
      email,
      password,
      photo,
      idDocument,
      points,
      active,
    } = req.body || {};

    let playerObjectId = null;
    try {
      playerObjectId = new ObjectId(id);
    } catch {
      return res.status(400).send({ message: "Invalid player id" });
    }

    const updates = {
      name,
      mobile,
      dob,
      gender,
      email,
      photo,
      idDocument,
      points,
      active,
    };

    if (password) {
      updates.password = password;
    }

    const collection = db.collection(collectionName);
    const emailOrMobileFilters = [
      ...(email ? [{ email }] : []),
      ...(mobile ? [{ mobile }] : []),
    ];

    if (emailOrMobileFilters.length > 0) {
      let effectiveClientId = clientId;
      if (!effectiveClientId) {
        const current = await collection.findOne({ _id: playerObjectId });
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
        if (playerObjectId) {
          excludeFilters.push({ _id: playerObjectId });
        }

        const existing = await collection.findOne({
          $and: [
            { $or: clientFilters },
            { $or: emailOrMobileFilters },
            { $nor: excludeFilters },
          ],
        });

        if (existing?.email === email) {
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

    const query = { _id: playerObjectId };
    const result = await collection.updateOne(query, { $set: updates });
    return res.status(200).send(result);
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Error updating player" });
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
    return res.status(500).send({ message: "Error deleting player" });
  }
});

router.post("/bulk", async (req, res) => {
  const { ids } = req.body;

  if (!Array.isArray(ids)) {
    return res.status(400).json({ error: "ids must be an array" });
  }

  try {
    const objectIds = ids.map((id) => new ObjectId(id));

    const players = await db
      .collection(collectionName)
      .find(
        { _id: { $in: objectIds } },
        { projection: { _id: 1, name: 1, uid: 1, points: 1 } },
      )
      .toArray();

    res.json(players);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch players" });
  }
});

export default router;
