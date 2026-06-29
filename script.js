const DB = {
  get: (key) => JSON.parse(localStorage.getItem(key)) || null,
  set: (key, val) => localStorage.setItem(key, JSON.stringify(val)),
  remove: (key) => localStorage.removeItem(key),
};

const incomeCats = ["Salary", "Freelancing", "Investment", "Bonus", "Other"];
const expenseCats = [
  "Food",
  "Shopping",
  "Rent",
  "Bills",
  "Entertainment",
  "Transport",
  "Healthcare",
  "Other",
];

const app = {
  currentUser: null,
  transactions: [],
  settings: { fullName: "", currency: "$" },
  chartInstance: null,

  init() {
    const savedTheme = DB.get("theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.getElementById("theme-toggle").checked = savedTheme === "dark";

    this.currentUser = DB.get("currentUser");
    if (this.currentUser) {
      this.loadUserData();
      this.navigate("dashboard");
    } else {
      this.navigate("login");
    }

    this.setupEventListeners();
    this.updateCategories();
    document.getElementById("tx-date").valueAsDate = new Date();
  },

  loadUserData() {
    const users = DB.get("users") || {};
    const userData = users[this.currentUser] || {
      transactions: [],
      settings: { fullName: this.currentUser, currency: "$" },
    };
    this.transactions = userData.transactions || [];
    this.settings = userData.settings || {
      fullName: this.currentUser,
      currency: "$",
    };

    document.getElementById("display-fullname").textContent =
      this.settings.fullName;
    document.getElementById("set-fullname").value = this.settings.fullName;
    document.getElementById("set-currency").value = this.settings.currency;
  },

  saveUserData() {
    const users = DB.get("users") || {};
    users[this.currentUser] = {
      ...users[this.currentUser],
      transactions: this.transactions,
      settings: this.settings,
    };
    DB.set("users", users);
  },

  navigate(view) {
    document.getElementById("view-login").classList.add("hidden");
    document.getElementById("view-register").classList.add("hidden");
    document.getElementById("view-main").classList.add("hidden");
    document.getElementById("section-dashboard").classList.add("hidden");
    document.getElementById("section-settings").classList.add("hidden");

    if (view === "login")
      document.getElementById("view-login").classList.remove("hidden");
    if (view === "register")
      document.getElementById("view-register").classList.remove("hidden");
    if (view === "dashboard" || view === "settings") {
      document.getElementById("view-main").classList.remove("hidden");
      document.getElementById(`section-${view}`).classList.remove("hidden");

      document
        .querySelectorAll(".sidebar-nav a")
        .forEach((el) => el.classList.remove("active"));
      document.getElementById(`nav-${view}`).classList.add("active");

      document.getElementById("sidebar").classList.remove("active");

      if (view === "dashboard") {
        this.updateDashboard();
      }
    }
  },
  login(e) {
    e.preventDefault();
    const user = document.getElementById("login-username").value.trim();
    const pass = document.getElementById("login-password").value;
    const users = DB.get("users") || {};

    if (users[user] && users[user].password === pass) {
      DB.set("currentUser", user);
      this.currentUser = user;
      this.loadUserData();

      Swal.fire({
        title: "Success",
        text: "Login Successful",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
      setTimeout(() => this.navigate("dashboard"), 1000);
      document.getElementById("form-login").reset();
    } else {
      Swal.fire({
        title: "Error",
        text: "Invalid Username or Password",
        icon: "error",
      });
    }
  },

  register(e) {
    e.preventDefault();
    const user = document.getElementById("reg-username").value.trim();
    const pass = document.getElementById("reg-password").value;
    const users = DB.get("users") || {};

    if (users[user]) {
      Swal.fire({
        title: "Error",
        text: "Username already exists.",
        icon: "warning",
      });
      return;
    }

    if (pass.length < 5) {
      Swal.fire({
        title: "Error",
        text: "Password must be at least 5 characters.",
        icon: "warning",
      });
      return;
    }

    users[user] = {
      password: pass,
      transactions: [],
      settings: { fullName: user, currency: "$" },
    };
    DB.set("users", users);

    Swal.fire({
      title: "Success",
      text: "Account Created Successfully",
      icon: "success",
      timer: 1500,
      showConfirmButton: false,
    });
    setTimeout(() => this.navigate("login"), 1000);
    document.getElementById("form-register").reset();
  },

  logout() {
    DB.remove("currentUser");
    this.currentUser = null;
    this.navigate("login");
  },

  toggleTheme() {
    const isDark = document.getElementById("theme-toggle").checked;
    const theme = isDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    DB.set("theme", theme);
    Swal.fire({
      title: "Success",
      text: "Theme Changed",
      icon: "success",
      toast: true,
      position: "top-end",
      timer: 1500,
      showConfirmButton: false,
    });
    this.initChart();
  },

  updateProfile(e) {
    e.preventDefault();
    this.settings.fullName = document
      .getElementById("set-fullname")
      .value.trim();
    this.settings.currency = document.getElementById("set-currency").value;

    document.getElementById("display-fullname").textContent =
      this.settings.fullName;
    this.saveUserData();
    this.updateDashboard();

    Swal.fire({
      title: "Success",
      text: "Profile Updated",
      icon: "success",
      toast: true,
      position: "top-end",
      timer: 1500,
      showConfirmButton: false,
    });
  },

  resetData() {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this! All transactions will be deleted.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, reset it!",
    }).then((result) => {
      if (result.isConfirmed) {
        this.transactions = [];
        this.settings = { fullName: this.currentUser, currency: "$" };
        this.saveUserData();
        this.loadUserData();
        this.updateDashboard();
        Swal.fire("Deleted!", "Your data has been reset.", "success");
      }
    });
  },

  openModal(txId = null) {
    document.getElementById("tx-modal").classList.add("active");
    if (txId) {
      const tx = this.transactions.find((t) => t.id === txId);
      document.getElementById("modal-title").textContent = "Edit Transaction";
      document.getElementById("tx-id").value = tx.id;
      document.getElementById("tx-type").value = tx.type;
      this.updateCategories();
      document.getElementById("tx-desc").value = tx.desc;
      document.getElementById("tx-amount").value = tx.amount;
      document.getElementById("tx-date").value = tx.date;
      document.getElementById("tx-category").value = tx.category;
    } else {
      document.getElementById("modal-title").textContent = "Add Transaction";
      document.getElementById("form-transaction").reset();
      document.getElementById("tx-id").value = "";
      this.updateCategories();
      document.getElementById("tx-date").valueAsDate = new Date();
    }
  },

  closeModal() {
    document.getElementById("tx-modal").classList.remove("active");
  },

  updateCategories() {
    const type = document.getElementById("tx-type").value;
    const catSelect = document.getElementById("tx-category");
    catSelect.innerHTML = "";
    const cats = type === "Income" ? incomeCats : expenseCats;
    cats.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      catSelect.appendChild(opt);
    });
  },

  saveTransaction(e) {
    e.preventDefault();
    const id = document.getElementById("tx-id").value;
    const txData = {
      id: id || Date.now().toString(),
      type: document.getElementById("tx-type").value,
      desc: document.getElementById("tx-desc").value.trim(),
      amount: parseFloat(document.getElementById("tx-amount").value),
      date: document.getElementById("tx-date").value,
      category: document.getElementById("tx-category").value,
    };

    if (id) {
      const idx = this.transactions.findIndex((t) => t.id === id);
      this.transactions[idx] = txData;
      Swal.fire({
        title: "Success",
        text: "Transaction Updated",
        icon: "success",
        toast: true,
        position: "top-end",
        timer: 1500,
        showConfirmButton: false,
      });
    } else {
      this.transactions.push(txData);
      Swal.fire({
        title: "Success",
        text: "Transaction Added",
        icon: "success",
        toast: true,
        position: "top-end",
        timer: 1500,
        showConfirmButton: false,
      });
    }
    this.saveUserData();
    this.updateDashboard();
    this.closeModal();
  },
  deleteTransaction(id) {
    Swal.fire({
      title: "Delete Transaction?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, delete",
    }).then((result) => {
      if (result.isConfirmed) {
        this.transactions = this.transactions.filter((t) => t.id !== id);
        this.saveUserData();
        this.updateDashboard();
        Swal.fire({
          title: "Deleted",
          text: "Transaction Deleted",
          icon: "success",
          toast: true,
          position: "top-end",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    });
  },
  formatMoney(amount) {
    return `${this.settings.currency}${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  },

  updateDashboard() {
    const income = this.transactions
      .filter((t) => t.type === "Income")
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = this.transactions
      .filter((t) => t.type === "Expense")
      .reduce((sum, t) => sum + t.amount, 0);
    const balance = income - expense;

    document.getElementById("card-balance").textContent =
      this.formatMoney(balance);
    document.getElementById("card-income").textContent =
      this.formatMoney(income);
    document.getElementById("card-expense").textContent =
      this.formatMoney(expense);
    document.getElementById("card-count").textContent =
      this.transactions.length;

    this.renderTransactions();
    this.initChart();
  },

  renderTransactions() {
    const list = document.getElementById("tx-list");
    list.innerHTML = "";

    const search = document.getElementById("search-tx").value.toLowerCase();
    const filter = document.getElementById("filter-type").value;

    const filtered = this.transactions
      .filter((t) => {
        const matchSearch =
          t.desc.toLowerCase().includes(search) ||
          t.category.toLowerCase().includes(search);
        const matchType = filter === "All" || t.type === filter;
        return matchSearch && matchType;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filtered.length === 0) {
      list.innerHTML =
        '<p style="text-align:center; color:var(--text-muted); padding: 1rem;">No transactions found.</p>';
      return;
    }

    filtered.forEach((tx) => {
      const isInc = tx.type === "Income";
      const sign = isInc ? "+" : "-";
      const colorClass = isInc ? "tx-income" : "tx-expense";

      const div = document.createElement("div");
      div.className = "transaction-item";
      div.innerHTML = `
                        <div class="tx-info">
                            <h4>${tx.desc}</h4>
                            <p>${tx.date} • ${tx.category}</p>
                        </div>
                        <div style="display:flex; align-items:center;">
                            <span class="tx-amount ${colorClass}">${sign}${this.formatMoney(tx.amount)}</span>
                            <div class="tx-actions">
                                <button onclick="app.openModal('${tx.id}')"><i class="fas fa-edit"></i></button>
                                <button onclick="app.deleteTransaction('${tx.id}')"><i class="fas fa-trash"></i></button>
                            </div>
                        </div>
                    `;
      list.appendChild(div);
    });
  },

  initChart() {
    const ctx = document.getElementById("financeChart").getContext("2d");

    // Group by dates for chart
    const dateMap = {};
    this.transactions.forEach((t) => {
      if (!dateMap[t.date]) dateMap[t.date] = { inc: 0, exp: 0 };
      if (t.type === "Income") dateMap[t.date].inc += t.amount;
      else dateMap[t.date].exp += t.amount;
    });

    const labels = Object.keys(dateMap).sort(
      (a, b) => new Date(a) - new Date(b),
    );
    const incData = labels.map((l) => dateMap[l].inc);
    const expData = labels.map((l) => dateMap[l].exp);

    const isDark =
      document.documentElement.getAttribute("data-theme") === "dark";
    const gridColor = isDark ? "#334155" : "#e2e8f0";
    const textColor = isDark ? "#94a3b8" : "#64748b";

    if (this.chartInstance) this.chartInstance.destroy();

    this.chartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels: labels.length ? labels : ["No Data"],
        datasets: [
          {
            label: "Income",
            data: incData.length ? incData : [0],
            backgroundColor: "#10b981",
            borderRadius: 4,
          },
          {
            label: "Expenses",
            data: expData.length ? expData : [0],
            backgroundColor: "#ef4444",
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor } },
        },
        scales: {
          y: { grid: { color: gridColor }, ticks: { color: textColor } },
          x: { grid: { display: false }, ticks: { color: textColor } },
        },
      },
    });
  },

  setupEventListeners() {
    document
      .getElementById("form-login")
      .addEventListener("submit", (e) => this.login(e));
    document
      .getElementById("form-register")
      .addEventListener("submit", (e) => this.register(e));
    document
      .getElementById("form-settings")
      .addEventListener("submit", (e) => this.updateProfile(e));
    document
      .getElementById("form-transaction")
      .addEventListener("submit", (e) => this.saveTransaction(e));
  },
};

document.addEventListener("DOMContentLoaded", () => app.init());
