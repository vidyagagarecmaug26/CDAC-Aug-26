import { useEffect, useState } from "react";

import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Snackbar,
  IconButton
} from "@mui/material";

import {
  Add,
  Category,
  Edit,
  Delete,
  AccountBalanceWallet
} from "@mui/icons-material";

import DashboardLayout from "../../layouts/DashboardLayout";
import api from "../../services/api";

function Categories() {

  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  // CATEGORY DIALOG
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);

  // DELETE DIALOG
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  // ADD AMOUNT DIALOG
  const [amountOpen, setAmountOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [amountData, setAmountData] = useState({
    amount: "",
    description: ""
  });

  const [successMessage, setSuccessMessage] = useState("");

  // CATEGORY FORM DATA
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    description: "",
    amount: ""
  });

  // GET CATEGORIES AND TRANSACTIONS
  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/categories");
      setCategories(response.data.categories || []);

      const transactionResponse = await api.get("/transactions");
      setTransactions(transactionResponse.data.transactions || []);

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Failed to fetch categories."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD CATEGORIES
  useEffect(() => {
    fetchCategories();
  }, []);

  // CALCULATE TOTAL AMOUNT FOR EACH CATEGORY
  const getCategoryTotal = (categoryId) => {
    return transactions
      .filter((transaction) => {
        const transactionCategoryId =
          transaction.categoryId?._id ||
          transaction.categoryId;
        return transactionCategoryId === categoryId;
      })
      .reduce(
        (total, transaction) =>
          total + Number(transaction.amount || 0),
        0
      );
  };

  // FORMAT AMOUNT
  const formatAmount = (amount) => {
    return Number(amount).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });
  };

  // OPEN ADD CATEGORY
  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({
      name: "",
      type: "",
      description: "",
      amount: ""
    });
    setFormError("");
    setOpen(true);
  };

  // OPEN EDIT CATEGORY
  const handleEdit = (category) => {
    setEditId(category._id);
    setFormData({
      name: category.name,
      type: category.type,
      description: category.description || "",
      amount: ""
    });
    setFormError("");
    setOpen(true);
  };

  // CLOSE CATEGORY DIALOG
  const handleClose = () => {
    if (!saving) {
      setOpen(false);
    }
  };

  // HANDLE CATEGORY INPUT
  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previousData) => ({
      ...previousData,
      [name]: value
    }));
  };

  // ADD OR UPDATE CATEGORY
  const handleSubmit = async () => {
    const { name, type, description, amount } = formData;

    if (!name.trim()) {
      setFormError("Please enter category name.");
      return;
    }

    const categoryNameRegex = /^[A-Za-z][A-Za-z\s&'-]*$/;
    if (!categoryNameRegex.test(name.trim())) {
        setFormError("Category name should contain only letters.");
        return;
    }

    if (!type) {
      setFormError("Please select category type.");
      return;
    }

    if (!editId) {
      if (
        !amount ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0
      ) {
        setFormError(
          "Please enter a valid amount greater than zero."
        );
        return;
      }
    }

    try {
      setSaving(true);
      setFormError("");

      const categoryData = {
        name: name.trim(),
        type,
        description: description.trim()
      };

      let response;

      if (editId) {
        response = await api.put(
          `/categories/${editId}`,
          categoryData
        );
      } else {
        response = await api.post(
          "/categories",
          {
            ...categoryData,
            amount: Number(amount)
          }
        );
      }

      setOpen(false);
      setSuccessMessage(
        response.data.message ||
        "Category saved successfully."
      );
      await fetchCategories();

    } catch (error) {
      setFormError(
        error.response?.data?.message ||
        "Failed to save category."
      );
    } finally {
      setSaving(false);
    }
  };

  // OPEN ADD AMOUNT DIALOG
  const handleAmountOpen = (category) => {
    setSelectedCategory(category);
    setAmountData({
      amount: "",
      description: ""
    });
    setFormError("");
    setAmountOpen(true);
  };

  // CLOSE ADD AMOUNT DIALOG
  const handleAmountClose = () => {
    if (!saving) {
      setAmountOpen(false);
      setSelectedCategory(null);
    }
  };

  // HANDLE ADD AMOUNT INPUT
  const handleAmountChange = (event) => {
    const { name, value } = event.target;
    setAmountData((previousData) => ({
      ...previousData,
      [name]: value
    }));
  };

  // ADD AMOUNT TO EXISTING CATEGORY
  const handleAddAmount = async () => {
    const money = Number(amountData.amount);

    if (
      !amountData.amount ||
      !Number.isFinite(money) ||
      money <= 0
    ) {
      setFormError(
        "Please enter a valid amount greater than zero."
      );
      return;
    }

    try {
      setSaving(true);
      setFormError("");

      const response = await api.post(
        `/categories/${selectedCategory._id}/add-amount`,
        {
          amount: money,
          description: amountData.description.trim()
        }
      );

      setAmountOpen(false);
      setSelectedCategory(null);
      setSuccessMessage(
        response.data.message ||
        "Amount added successfully."
      );
      await fetchCategories();

    } catch (error) {
      setFormError(
        error.response?.data?.message ||
        "Failed to add amount."
      );
    } finally {
      setSaving(false);
    }
  };

  // OPEN DELETE CONFIRMATION
  const handleDeleteClick = (id) => {
    setDeleteId(id);
    setDeleteOpen(true);
  };

  // DELETE CATEGORY
  const handleDelete = async () => {
    try {
      setDeleting(true);
      const response = await api.delete(
        `/categories/${deleteId}`
      );

      setDeleteOpen(false);
      setDeleteId(null);
      setSuccessMessage(response.data.message);
      await fetchCategories();

    } catch (error) {
      setDeleteOpen(false);
      setSuccessMessage(
        error.response?.data?.message ||
        "Failed to delete category."
      );
    } finally {
      setDeleting(false);
    }
  };
    return (
    <DashboardLayout>
      <Box>
        {/* PAGE HEADER */}
        <Typography
          variant="h4"
          fontWeight="bold"
          color="#172033"
        >
          Categories
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ mt: 1, mb: 4 }}
        >
          Manage your income and expense categories.
        </Typography>

        {/* CATEGORY CARD */}
        <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
          <CardContent sx={{ p: 3 }}>
            {/* CARD HEADER */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 3
              }}
            >
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={handleOpenAdd}
              >
                Add Category
              </Button>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", my: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {categories.map((category) => (
                  <Box
                    key={category._id}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      p: 2,
                      border: "1px solid #e0e0e0",
                      borderRadius: 2
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                      <Category color="action" />
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {category.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {category.description}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <Chip
                        label={category.type.toUpperCase()}
                        color={category.type === "income" ? "success" : "error"}
                        size="small"
                      />
                      <Typography variant="subtitle1" fontWeight="bold">
                        ₹{formatAmount(getCategoryTotal(category._id))}
                      </Typography>
                      <Box>
                        <IconButton onClick={() => handleAmountOpen(category)} color="primary">
                          <AccountBalanceWallet />
                        </IconButton>
                        <IconButton onClick={() => handleEdit(category)} color="info">
                          <Edit />
                        </IconButton>
                        <IconButton onClick={() => handleDeleteClick(category._id)} color="error">
                          <Delete />
                        </IconButton>
                      </Box>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* CATEGORY FORM DIALOG */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{editId ? "Edit Category" : "Add Category"}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            
            <TextField
              label="Category Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              fullWidth
            />

            <TextField
              select
              label="Type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              fullWidth
            >
              <MenuItem value="income">Income</MenuItem>
              <MenuItem value="expense">Expense</MenuItem>
            </TextField>

            <TextField
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              fullWidth
              multiline
              rows={2}
            />

            {!editId && (
              <TextField
                label="Initial Amount"
                name="amount"
                type="number"
                value={formData.amount}
                onChange={handleChange}
                fullWidth
                inputProps={{ min: "0.01", step: "any" }}
              />
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ADD AMOUNT DIALOG */}
      <Dialog open={amountOpen} onClose={handleAmountClose} fullWidth maxWidth="xs">
        <DialogTitle>Add Amount - {selectedCategory?.name}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <TextField
              label="Amount"
              name="amount"
              type="number"
              value={amountData.amount}
              onChange={handleAmountChange}
              fullWidth
              inputProps={{ min: "0.01", step: "any" }}
            />

            <TextField
              label="Description"
              name="description"
              value={amountData.description}
              onChange={handleAmountChange}
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleAmountClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleAddAmount} variant="contained" disabled={saving}>
            {saving ? "Adding..." : "Add"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={deleteOpen} onClose={() => !deleting && setDeleteOpen(false)}>
        <DialogTitle>Delete Category</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this category?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</Button>
          <Button onClick={handleDelete} variant="contained" color="error" disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* NOTIFICATIONS */}
      <Snackbar
        open={Boolean(successMessage)}
        autoHideDuration={3000}
        onClose={() => setSuccessMessage("")}
        message={successMessage}
      />
    </DashboardLayout>
  );
}

export default Categories;

