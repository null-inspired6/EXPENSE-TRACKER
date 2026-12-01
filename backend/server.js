const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Mongoose Schema and Model for Transactions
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

// Shared helper to validate transaction request bodies for POST and PUT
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

// Root test route
app.get("/", (req, res) => {
  res.json({ message: "Personal Expense Tracker API is running" });
});

// GET /api/transactions - Fetch all transactions
app.get("/api/transactions", async (req, res) => {
  try {
    const transactions = await Transaction.find().sort({ date: -1, createdAt: -1 });
    res.status(200).json(transactions);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch transactions.", error: error.message });
  }
});

// POST /api/transactions - Add a new transaction
app.post("/api/transactions", async (req, res) => {
  try {
    const { error, data } = validateTransactionData(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const createdTransaction = await Transaction.create(data);
    res.status(201).json(createdTransaction);
  } catch (error) {
    res.status(500).json({ message: "Failed to add transaction.", error: error.message });
  }
});

// PUT /api/transactions/:id - Update an existing transaction
app.put("/api/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid transaction ID." });
    }

    const { error, data } = validateTransactionData(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const updatedTransaction = await Transaction.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });

    if (!updatedTransaction) {
      return res.status(404).json({ message: "Transaction not found." });
    }

    res.status(200).json(updatedTransaction);
  } catch (error) {
    res.status(500).json({ message: "Failed to update transaction.", error: error.message });
  }
});

// DELETE /api/transactions/:id - Delete a transaction
app.delete("/api/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid transaction ID." });
    }

    const deletedTransaction = await Transaction.findByIdAndDelete(id);
    if (!deletedTransaction) {
      return res.status(404).json({ message: "Transaction not found." });
    }

    res.status(200).json({ message: "Transaction deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete transaction.", error: error.message });
  }
});

// Connect to MongoDB Atlas and start the Express server
async function startServer() {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri || mongoUri.includes("<username>")) {
      console.error("Error: Please set a valid MONGO_URI in backend/.env before starting the server.");
      process.exit(1);
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB Atlas");

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
}

startServer();
