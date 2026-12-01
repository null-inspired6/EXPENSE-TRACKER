import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "https://expense-tracker-1-oomm.onrender.com/api/transactions";

const CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Salary",
  "Education",
  "Other",
];

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function formatAmount(value) {
  return Number(value).toFixed(2);
}

function App() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form states
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(getTodayDate());
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch all transactions when the component loads
  useEffect(() => {
    fetchTransactions();
  }, []);

  async function fetchTransactions() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch transactions.");
      }

      setTransactions(data);
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server. Please check if backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setTitle("");
    setAmount("");
    setType("expense");
    setCategory("Food");
    setDate(getTodayDate());
    setEditingId(null);
    setFormError("");
  }

  // Handle Add or Update Transaction form submit
  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    // Basic client-side validation
    if (!title.trim()) {
      setFormError("Please enter a transaction title.");
      return;
    }

    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      setFormError("Please enter a positive amount greater than 0.");
      return;
    }

    if (!category) {
      setFormError("Please select a category.");
      return;
    }

    if (!date) {
      setFormError("Please select a date.");
      return;
    }

    const transactionData = {
      title: title.trim(),
      amount: parsedAmount,
      type,
      category,
      date,
    };

    setSubmitting(true);

    try {
      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(transactionData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save transaction.");
      }

      resetForm();
      await fetchTransactions();
    } catch (err) {
      setFormError(err.message || "Something went wrong while saving the transaction.");
    } finally {
      setSubmitting(false);
    }
  }

  // Load selected transaction values into the form for editing
  function handleEdit(transaction) {
    setEditingId(transaction._id);
    setTitle(transaction.title);
    setAmount(String(transaction.amount));
    setType(transaction.type);
    setCategory(transaction.category);
    setDate(transaction.date);
    setFormError("");
  }

  // Delete transaction after user confirmation
  async function handleDelete(id) {
    const confirmed = window.confirm("Are you sure you want to delete this transaction?");
    if (!confirmed) {
      return;
    }

    setError("");

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete transaction.");
      }

      if (editingId === id) {
        resetForm();
      }

      await fetchTransactions();
    } catch (err) {
      setError(err.message || "Could not delete transaction.");
    }
  }

  // Calculate dashboard totals using filter() and reduce()
  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const remainingBalance = totalIncome - totalExpenses;

  return (
    <div className="container">
      <header className="header">
        <h1>Personal Expense Tracker</h1>
        <p>Track your income, expenses, and remaining balance</p>
      </header>

      {/* Dashboard Summary Cards */}
      <section className="summary-grid">
        <div className="card summary-card">
          <h3>Total Income</h3>
          <p className="amount income-text">₹{formatAmount(totalIncome)}</p>
        </div>

        <div className="card summary-card">
          <h3>Total Expenses</h3>
          <p className="amount expense-text">₹{formatAmount(totalExpenses)}</p>
        </div>

        <div className="card summary-card">
          <h3>Remaining Balance</h3>
          <p
            className={`amount ${
              remainingBalance >= 0 ? "income-text" : "expense-text"
            }`}
          >
            ₹{formatAmount(remainingBalance)}
          </p>
        </div>
      </section>

      {/* Add / Edit Transaction Form */}
      <section className="card form-section">
        <h2>{editingId ? "Edit Transaction" : "Add Transaction"}</h2>

        {formError && <p className="error-message">{formError}</p>}

        <form onSubmit={handleSubmit} className="transaction-form">
          <div className="form-group">
            <label htmlFor="title">Transaction Title</label>
            <input
              id="title"
              type="text"
              placeholder="e.g., Grocery Shopping, Monthly Salary"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="amount">Amount (₹)</label>
              <input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g., 500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="type">Type</label>
              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                ? "Update Transaction"
                : "Add Transaction"}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Transaction History Table */}
      <section className="card history-section">
        <h2>Transaction History</h2>

        {error && <p className="error-message">{error}</p>}

        {loading ? (
          <p className="status-message">Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <p className="status-message">
            No transactions found. Add your first transaction above.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="transaction-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td>{transaction.title}</td>
                    <td>{transaction.category}</td>
                    <td>
                      <span
                        className={`badge ${
                          transaction.type === "income"
                            ? "badge-income"
                            : "badge-expense"
                        }`}
                      >
                        {transaction.type === "income" ? "Income" : "Expense"}
                      </span>
                    </td>
                    <td
                      className={
                        transaction.type === "income"
                          ? "income-text"
                          : "expense-text"
                      }
                    >
                      {transaction.type === "income" ? "+" : "-"}₹
                      {formatAmount(transaction.amount)}
                    </td>
                    <td>{transaction.date}</td>
                    <td className="action-buttons">
                      <button
                        type="button"
                        className="btn btn-edit"
                        onClick={() => handleEdit(transaction)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-delete"
                        onClick={() => handleDelete(transaction._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
