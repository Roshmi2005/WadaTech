/**
 * Optional: permanently remove legacy citizenship numbers from stored
 * birth and citizenship applications. The API already hides them.
 * Usage: npm run migrate:birth
 */
import "dotenv/config";
import mongoose from "mongoose";
import Application from "../models/Application.js";
import { BIRTH, CITIZENSHIP, stripCitizenNumber } from "../utils/applicationDetails.js";

await mongoose.connect(process.env.MONGODB_URI);
const records = await Application.collection.find({ applicationType: { $in: [BIRTH, CITIZENSHIP] } }).toArray();
let updated = 0;
for (const record of records) {
  if (!record.details) continue;
  const clean = stripCitizenNumber(record.details);
  if (JSON.stringify(clean) !== JSON.stringify(record.details)) {
    await Application.collection.updateOne({ _id: record._id }, { $set: { details: clean } });
    updated += 1;
  }
}
console.log(`Checked ${records.length} birth and citizenship applications, updated ${updated}.`);
await mongoose.disconnect();
