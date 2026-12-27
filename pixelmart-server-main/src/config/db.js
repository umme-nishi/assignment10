import { MongoClient } from "mongodb";
import { env } from "./env.js";

let client;
let db;

export async function connectDB() {
  if (db) return { client, db };
  client = new MongoClient(env.MONGODB_URI);
  await client.connect();
  db = client.db(env.DB_NAME);

  // Challenge 3: Database Optimization via MongoDB Indexes
  await Promise.all([
    db.collection("products").createIndex({ title: "text", shortDescription: "text", tags: "text" }),
    db.collection("products").createIndex({ status: 1, categoryName: 1, price: 1 }),
    db.collection("products").createIndex({ status: 1, totalSales: -1 }),
    db.collection("products").createIndex({ status: 1, averageRating: -1 }),
    db.collection("products").createIndex({ sellerId: 1, createdAt: -1 }),
    db.collection("reviews").createIndex({ productId: 1, buyerId: 1 }, { unique: true }),
    db.collection("orders").createIndex({ buyerId: 1, createdAt: -1 }),
    db.collection("orders").createIndex({ orderNumber: 1 }, { unique: true }),
    db.collection("payments").createIndex({ transactionId: 1 }, { unique: true, sparse: true }),
  ]);

  console.log(`Connected to MongoDB: ${env.DB_NAME}`);
  return { client, db };
}

export function getDB() {
  if (!db) throw new Error("Database not initialized. Call connectDB() first.");
  return db;
}

export function getClient() {
  if (!client) throw new Error("MongoClient not initialized.");
  return client;
}
