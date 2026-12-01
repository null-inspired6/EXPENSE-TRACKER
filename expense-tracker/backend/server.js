
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
  : true;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Serve Vite frontend if the dist folder exists
const distPath = path.join(__dirname, "dist");

if (existsSync(distPath)) {
  app.use(express.static(distPath));
}

// Mongoose Schema
const transactionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be a positive number"],
    },
    type: {
      type: String,
      required: [true, "Type is required"],
      enum: ["income", "expense"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model("Transaction", transactionSchema);

// Validate transaction data
function validateTransactionData(body) {
  const { title, amount, type, category, date } = body || {};

  if (!title || typeof title !== "string" || !title.trim()) {
    return { error: "Transaction title is required." };
  }

  const parsedAmount = Number(amount);

  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return { error: "Amount must be a positive number greater than 0." };
  }

  if (type !== "income" && type !== "expense") {
    return { error: "Type must be either 'income' or 'expense'." };
  }

  if (!category || typeof category !== "string" || !category.trim()) {
    return { error: "Category is required." };
  }

  if (!date || typeof date !== "string" || !date.trim()) {
    return { error: "Date is required." };
  }

  return {
    data: {
      title: title.trim(),
      amount: parsedAmount,
      type,
      category: category.trim(),
      date: date.trim(),
    },
  };
}

// API health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    message: "Expense Tracker API is running",
    database:
      mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
  });
});

// Root route
app.get("/", (req, res) => {
  if (existsSync(path.join(distPath, "index.html"))) {
    return res.sendFile(path.join(distPath, "index.html"));
  }

  res.json({ message: "Personal Expense Tracker API is running" });
});

// GET: Fetch all transactions
app.get("/api/transactions", async (req, res) => {
  try {
    const transactions = await Transaction.find().sort({
      date: -1,
      createdAt: -1,
    });

    res.status(200).json(transactions);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch transactions.",
      error: error.message,
    });
  }
});

// POST: Add a transaction
app.post("/api/transactions", async (req, res) => {
  try {
    const { error, data } = validateTransactionData(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const createdTransaction = await Transaction.create(data);

    res.status(201).json(createdTransaction);
  } catch (error) {
    res.status(500).json({
      message: "Failed to add transaction.",
      error: error.message,
    });
  }
});

// PUT: Update a transaction
app.put("/api/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID.",
      });
    }

    const { error, data } = validateTransactionData(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const updatedTransaction = await Transaction.findByIdAndUpdate(
      id,
      data,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedTransaction) {
      return res.status(404).json({
        message: "Transaction not found.",
      });
    }

    res.status(200).json(updatedTransaction);
  } catch (error) {
    res.status(500).json({
      message: "Failed to update transaction.",
      error: error.message,
    });
  }
});

// DELETE: Delete a transaction
app.delete("/api/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID.",
      });
    }

    const deletedTransaction = await Transaction.findByIdAndDelete(id);

    if (!deletedTransaction) {
      return res.status(404).json({
        message: "Transaction not found.",
      });
    }

    res.status(200).json({
      message: "Transaction deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete transaction.",
      error: error.message,
    });
  }
});

// SPA fallback for React/Vite routes
app.get(/.*/, (req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({
      message: "API route not found.",
    });
  }

  const indexPath = path.join(distPath, "index.html");

  if (existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }

  next();
});

// Connect to MongoDB and start server
async function startServer() {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri || mongoUri.includes("<username>")) {
      throw new Error("Please configure a valid MONGO_URI environment variable.");
    }

    await mongoose.connect(mongoUri);

    console.log("Connected to MongoDB Atlas");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
