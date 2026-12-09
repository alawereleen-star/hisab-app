import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const STORAGE_KEY = "hisab_store_inventory_v1";

const DEFAULT_ACCOUNTS = ["حساب الأواعي", "حساب المكتبة"];

const DEFAULT_PRODUCTS_BY_ACCOUNT = {
  "حساب الأواعي": [
    {
      id: "cloth-1",
      name: "بجامة قطن فليس",
      category: "أواعي",
      stock: 14,
      cost: 11.0,
      price: 18.0,
    },
    {
      id: "cloth-2",
      name: "طقم دواخل قطني",
      category: "أواعي",
      stock: 20,
      cost: 4.5,
      price: 8.0,
    },
  ],
  "حساب المكتبة": [],
};

const DEFAULT_ENTRIES_BY_ACCOUNT = {
  "حساب الأواعي": [],
  "حساب المكتبة": [],
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        accounts: DEFAULT_ACCOUNTS,
        selectedAccount: "حساب الأواعي",
        productsByAccount: DEFAULT_PRODUCTS_BY_ACCOUNT,
        entriesByAccount: DEFAULT_ENTRIES_BY_ACCOUNT,
      };
    }
    const parsed = JSON.parse(raw);
    const accounts =
      Array.isArray(parsed.accounts) && parsed.accounts.length > 0
        ? parsed.accounts
        : DEFAULT_ACCOUNTS;

    const selectedAccount = accounts.includes(parsed.selectedAccount)
      ? parsed.selectedAccount
      : accounts[0];

    const productsByAccount = { ...DEFAULT_PRODUCTS_BY_ACCOUNT };
    if (parsed.productsByAccount && typeof parsed.productsByAccount === "object") {
      Object.assign(productsByAccount, parsed.productsByAccount);
    }
    accounts.forEach((acc) => {
      if (!Array.isArray(productsByAccount[acc])) {
        productsByAccount[acc] = [];
      }
    });

    const entriesByAccount = { ...DEFAULT_ENTRIES_BY_ACCOUNT };
    if (parsed.entriesByAccount && typeof parsed.entriesByAccount === "object") {
      Object.assign(entriesByAccount, parsed.entriesByAccount);
    }
    accounts.forEach((acc) => {
      if (!Array.isArray(entriesByAccount[acc])) {
        entriesByAccount[acc] = [];
      }
    });

    return {
      accounts,
      selectedAccount,
      productsByAccount,
      entriesByAccount,
    };
  } catch {
    return {
      accounts: DEFAULT_ACCOUNTS,
      selectedAccount: "حساب الأواعي",
      productsByAccount: DEFAULT_PRODUCTS_BY_ACCOUNT,
      entriesByAccount: DEFAULT_ENTRIES_BY_ACCOUNT,
    };
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [accounts, setAccounts] = useState(initial.accounts);
  const [selectedAccount, setSelectedAccount] = useState(initial.selectedAccount);
  const [productsByAccount, setProductsByAccount] = useState(initial.productsByAccount);
  const [entriesByAccount, setEntriesByAccount] = useState(initial.entriesByAccount);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");

  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [unlockText, setUnlockText] = useState("دخول");
  const [isEntering, setIsEntering] = useState(false);

  // "lock" | "sale" | "purchase" | "expense" | "summary" | "inventory"
  const [screen, setScreen] = useState("lock");
  const [filterType, setFilterType] = useState("الكل");

  // حقول البيع والشراء
  const [selectedProductIndex, setSelectedProductIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [unitCost, setUnitCost] = useState(0);
  const [note, setNote] = useState("");

  // إضافة صنف جديد مباشرةً من واجهة الشراء
  const [isNewPurchaseItem, setIsNewPurchaseItem] = useState(false);
  const [newPurchaseName, setNewPurchaseName] = useState("");
  const [newPurchaseSalePrice, setNewPurchaseSalePrice] = useState("");

  // حقول المصروف
  const [expenseCategory, setExpenseCategory] = useState("كهرباء");
  const [expenseAmount, setExpenseAmount] = useState(35.0);
  const [paySource, setPaySource] = useState("نقداً من الصندوق");

  // كاميرا / صورة دفتر اليوميات
  const [journalPhoto, setJournalPhoto] = useState("");
  const [journalPhotoName, setJournalPhotoName] = useState("");
  const [formMsg, setFormMsg] = useState("");

  // واجهة الجرد: بحث وإضافة وتعديل وحذف
  const [inventorySearch, setInventorySearch] = useState("");
  const [editingProductId, setEditingProductId] = useState(null);
  const [prodName, setProdName] = useState("");
  const [prodStock, setProdStock] = useState("");
  const [prodCost, setProdCost] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [invMsg, setInvMsg] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          accounts,
          selectedAccount,
          productsByAccount,
          entriesByAccount,
        })
      );
    } catch {
      // تجاهل أخطاء المساحة التخزينية إذا حصلت
    }
  }, [accounts, selectedAccount, productsByAccount, entriesByAccount]);

  const currentProducts = productsByAccount[selectedAccount] || [];
  const currentEntries = entriesByAccount[selectedAccount] || [];

  const safeIndex =
    currentProducts.length === 0
      ? 0
      : Math.min(selectedProductIndex, currentProducts.length - 1);

  const currentProduct = currentProducts[safeIndex] || null;

  useEffect(() => {
    if (!currentProduct) {
      setUnitPrice(0);
      if (!isNewPurchaseItem) {
        setUnitCost(0);
      }
      return;
    }
    if (screen === "sale") {
      setUnitPrice(currentProduct.price);
    } else if (screen === "purchase" && !isNewPurchaseItem) {
      setUnitCost(currentProduct.cost);
    }
  }, [safeIndex, screen, currentProduct, isNewPurchaseItem]);

  const totalSales = currentEntries
    .filter((e) => e.kind === "بيع")
    .reduce((acc, e) => acc + e.amount, 0);

  const totalPurchases = currentEntries
    .filter((e) => e.kind === "شراء")
    .reduce((acc, e) => acc + Math.abs(e.amount), 0);

  const totalExpenses = currentEntries
    .filter((e) => e.kind === "مصروف")
    .reduce((acc, e) => acc + Math.abs(e.amount), 0);

  const estimatedProfit = currentEntries
    .filter((e) => e.kind === "بيع")
    .reduce((acc, e) => acc + (e.profit || 0), 0);

  const netDailyProfit = estimatedProfit - totalExpenses;

  const filteredEntries =
    filterType === "الكل"
      ? currentEntries
      : currentEntries.filter((e) => {
          if (filterType === "مبيعات") return e.kind === "بيع";
          if (filterType === "مشتريات") return e.kind === "شراء";
          if (filterType === "مصاريف") return e.kind === "مصروف";
          return true;
        });

  const filteredInventory = currentProducts.filter((item) => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return true;
    return item.name.toLowerCase().includes(q);
  });

  const totalInventoryPieces = currentProducts.reduce(
    (sum, item) => sum + (Number(item.stock) || 0),
    0
  );

  const handleAddAccount = () => {
    const clean = newAccountName.trim();
    if (!clean) return;
    if (!accounts.includes(clean)) {
      setAccounts((prev) => [...prev, clean]);
      setProductsByAccount((prev) => ({ ...prev, [clean]: [] }));
      setEntriesByAccount((prev) => ({ ...prev, [clean]: [] }));
    }
    setSelectedAccount(clean);
    setSelectedProductIndex(0);
    setNewAccountName("");
    setShowAddForm(false);
  };

  const handleUnlock = () => {
    if (!pin.trim()) {
      setPinError(true);
      return;
    }
    setPinError(false);
    setIsEntering(true);
    setUnlockText("جاري الدخول...");
    setTimeout(() => {
      setIsEntering(false);
      setUnlockText("دخول");
      setPin("");
      setScreen("inventory");
    }, 500);
  };

  const switchTab = (nextScreen) => {
    setScreen(nextScreen);
    setFormMsg("");
    setInvMsg("");
    setNote("");
    setQty(1);
    setIsNewPurchaseItem(false);
    setNewPurchaseName("");
    setNewPurchaseSalePrice("");
    if (nextScreen === "sale" && currentProduct) {
      setUnitPrice(currentProduct.price);
    } else if (nextScreen === "purchase" && currentProduct) {
      setUnitCost(currentProduct.cost);
    } else if (nextScreen === "expense") {
      setExpenseAmount(35.0);
    }
  };

  const handleProductChange = (idx) => {
    const index = Number(idx);
    setSelectedProductIndex(index);
    const prod = currentProducts[index];
    if (prod) {
      setUnitPrice(prod.price);
      setUnitCost(prod.cost);
    }
  };

  const handleCameraChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setJournalPhoto(url);
    setJournalPhotoName(file.name);
    setFormMsg("تم التقاط / إرفاق صورة دفتر اليوميات بنجاح.");
  };

  const addEntryToAccount = (newEntry) => {
    setEntriesByAccount((prev) => ({
      ...prev,
      [selectedAccount]: [newEntry, ...(prev[selectedAccount] || [])],
    }));
  };

  const updateProductStock = (productId, deltaStock) => {
    setProductsByAccount((prev) => {
      const list = prev[selectedAccount] || [];
      return {
        ...prev,
        [selectedAccount]: list.map((p) =>
          p.id === productId
            ? { ...p, stock: Math.max(0, (Number(p.stock) || 0) + deltaStock) }
            : p
        ),
      };
    });
  };

  const handleSaveSale = () => {
    if (!currentProduct) {
      setFormMsg("لا يوجد صنف في هذا الحساب. أضف صنفاً من واجهة الجرد أولاً.");
      return;
    }
    const cleanQty = Math.max(1, Number(qty) || 1);
    const cleanPrice = Math.max(0, Number(unitPrice) || 0);
    const total = cleanQty * cleanPrice;
    const profit = cleanQty * Math.max(0, cleanPrice - Number(currentProduct.cost || 0));

    const titleText = note.trim()
      ? currentProduct.name + " (×" + cleanQty + ") - " + note.trim()
      : currentProduct.name + " (×" + cleanQty + ")";

    updateProductStock(currentProduct.id, -cleanQty);
    addEntryToAccount({
      id: Date.now(),
      kind: "بيع",
      title: titleText,
      amount: total,
      profit: profit,
      time: "الآن",
    });

    setNote("");
    setFormMsg("");
    setScreen("summary");
  };

  const handleSavePurchase = () => {
    const cleanQty = Math.max(1, Number(qty) || 1);
    const cleanCost = Math.max(0, Number(unitCost) || 0);
    const total = cleanQty * cleanCost;

    if (isNewPurchaseItem) {
      const cleanName = newPurchaseName.trim();
      if (!cleanName) {
        setFormMsg("يرجى إدخال اسم الصنف الجديد المراد شراؤه.");
        return;
      }

      const cleanSalePrice = Math.max(0, Number(newPurchaseSalePrice) || 0);
      const createdProduct = {
        id: "prod-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        name: cleanName,
        category: selectedAccount,
        stock: cleanQty,
        cost: cleanCost,
        price: cleanSalePrice,
      };

      setProductsByAccount((prev) => {
        const list = prev[selectedAccount] || [];
        return {
          ...prev,
          [selectedAccount]: [createdProduct, ...list],
        };
      });
      setSelectedProductIndex(0);

      const titleText = note.trim()
        ? cleanName + " (×" + cleanQty + ") - " + note.trim()
        : cleanName + " (×" + cleanQty + ")";

      addEntryToAccount({
        id: Date.now(),
        kind: "شراء",
        title: titleText,
        amount: -total,
        profit: 0,
        time: "الآن",
      });

      setNewPurchaseName("");
      setNewPurchaseSalePrice("");
      setIsNewPurchaseItem(false);
      setNote("");
      setFormMsg("");
      setScreen("summary");
      return;
    }

    if (!currentProduct) {
      setFormMsg("لا يوجد صنف في هذا الحساب. فعّلي خيار صنف جديد أو أضيفي صنفاً من الجرد.");
      return;
    }

    const titleText = note.trim()
      ? currentProduct.name + " (×" + cleanQty + ") - " + note.trim()
      : currentProduct.name + " (×" + cleanQty + ")";

    updateProductStock(currentProduct.id, cleanQty);
    addEntryToAccount({
      id: Date.now(),
      kind: "شراء",
      title: titleText,
      amount: -total,
      profit: 0,
      time: "الآن",
    });

    setNote("");
    setFormMsg("");
    setScreen("summary");
  };

  const handleSaveExpense = () => {
    const cleanAmt = Math.max(0, Number(expenseAmount) || 0);
    if (cleanAmt <= 0) {
      setFormMsg("يرجى إدخال مبلغ مصروف صحيح.");
      return;
    }

    const titleText = note.trim()
      ? expenseCategory + " - " + note.trim()
      : expenseCategory + " (" + paySource + ")";

    addEntryToAccount({
      id: Date.now(),
      kind: "مصروف",
      title: titleText,
      amount: -cleanAmt,
      profit: 0,
      time: "الآن",
    });

    setNote("");
    setFormMsg("");
    setScreen("summary");
  };

  const handleDeleteEntry = (id) => {
    setEntriesByAccount((prev) => ({
      ...prev,
      [selectedAccount]: (prev[selectedAccount] || []).filter((item) => item.id !== id),
    }));
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName("");
    setProdStock("");
    setProdCost("");
    setProdPrice("");
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    const cleanName = prodName.trim();
    if (!cleanName) {
      setInvMsg("يرجى إدخال اسم الصنف.");
      return;
    }

    const cleanStock = Math.max(0, parseInt(prodStock, 10) || 0);
    const cleanCost = Math.max(0, parseFloat(prodCost) || 0);
    const cleanPrice = Math.max(0, parseFloat(prodPrice) || 0);

    setProductsByAccount((prev) => {
      const list = prev[selectedAccount] || [];
      if (editingProductId) {
        return {
          ...prev,
          [selectedAccount]: list.map((item) =>
            item.id === editingProductId
              ? {
                  ...item,
                  name: cleanName,
                  stock: cleanStock,
                  cost: cleanCost,
                  price: cleanPrice,
                }
              : item
          ),
        };
      }

      const newItem = {
        id: "prod-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        name: cleanName,
        category: selectedAccount,
        stock: cleanStock,
        cost: cleanCost,
        price: cleanPrice,
      };

      return {
        ...prev,
        [selectedAccount]: [newItem, ...list],
      };
    });

    setInvMsg(
      editingProductId ? "تم تحديث الصنف وحفظه." : "تمت إضافة الصنف إلى " + selectedAccount + "."
    );
    resetProductForm();
  };

  const handleStartEditProduct = (item) => {
    setEditingProductId(item.id);
    setProdName(item.name);
    setProdStock(String(item.stock));
    setProdCost(String(item.cost));
    setProdPrice(String(item.price));
    setInvMsg("");
  };

  const handleDeleteProduct = (productId) => {
    if (!window.confirm("هل أنت متأكدة من حذف هذا الصنف من الجرد؟")) return;
    setProductsByAccount((prev) => {
      const list = prev[selectedAccount] || [];
      return {
        ...prev,
        [selectedAccount]: list.filter((item) => item.id !== productId),
      };
    });
    if (editingProductId === productId) {
      resetProductForm();
    }
    setInvMsg("تم حذف الصنف من الجرد.");
  };

  const handleQuickStockStep = (productId, diff) => {
    updateProductStock(productId, diff);
  };

  if (screen === "lock") {
    return (
      <div className="app-bg" dir="rtl">
        <div className="phone-card">
          <div className="lock-top-brand">
            <div className="brand-square">⊞</div>
            <h1 className="brand-name">حساب</h1>
            <span className="brand-pill">قفل الحساب</span>
            <p className="brand-sub">أدخل كلمة السر للوصول إلى حساباتك</p>
          </div>

          <div className="field-group">
            <div className="field-header-row">
              <span className="field-label">اختر القسم / الحساب</span>
              <span className="selected-badge">المحدد: {selectedAccount}</span>
            </div>

            <div className="acc-grid">
              {accounts.map((acc) => {
                const isSel = selectedAccount === acc;
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => {
                      setSelectedAccount(acc);
                      setSelectedProductIndex(0);
                    }}
                    className={"acc-btn " + (isSel ? "acc-btn-active" : "")}
                  >
                    {acc}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="add-acc-dash-btn"
            >
              + إضافة حساب / قسم
            </button>
          </div>

          {showAddForm && (
            <div className="inline-add-box">
              <input
                type="text"
                value={newAccountName}
                onChange={(e) => setNewAccountName(e.target.value)}
                placeholder="اسم الحساب الجديد..."
                className="soft-input"
              />
              <button type="button" onClick={handleAddAccount} className="dark-small-btn">
                إضافة
              </button>
            </div>
          )}

          <div className="field-group">
            <div className="field-header-row">
              <label htmlFor="pin-field" className="field-label">
                كلمة السر أو رمز PIN
              </label>
              <span className="hint-tag">مخفي</span>
            </div>

            <div className="pin-box">
              <input
                id="pin-field"
                type={showPin ? "text" : "password"}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (pinError) setPinError(false);
                }}
                placeholder="••••••"
                className="pin-input-clean"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="eye-btn"
              >
                {showPin ? "إخفاء" : "إظهار"}
              </button>
            </div>
            {pinError && <div className="err-msg">يرجى إدخال كلمة السر أو رمز PIN</div>}
          </div>

          <button
            type="button"
            disabled={isEntering}
            onClick={handleUnlock}
            className="primary-dark-btn"
          >
            {unlockText}
          </button>
        </div>
      </div>
    );
  }

  const saleTotal = (
    Math.max(1, Number(qty) || 1) * (Number(unitPrice) || 0)
  ).toFixed(2);
  const saleEstProfit = (
    Math.max(1, Number(qty) || 1) *
    Math.max(0, (Number(unitPrice) || 0) - Number(currentProduct ? currentProduct.cost : 0))
  ).toFixed(2);
  const purchaseTotal = (
    Math.max(1, Number(qty) || 1) * (Number(unitCost) || 0)
  ).toFixed(2);
  const nextStock = isNewPurchaseItem
    ? Math.max(1, Number(qty) || 1)
    : (currentProduct ? Number(currentProduct.stock) || 0 : 0) +
      Math.max(1, Number(qty) || 1);

  return (
    <div className="app-bg" dir="rtl">
      <div className="phone-card">
        <div className="top-meta-bar">
          <div className="account-switcher-row">
            {accounts.map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => {
                  setSelectedAccount(acc);
                  setSelectedProductIndex(0);
                  resetProductForm();
                  setIsNewPurchaseItem(false);
                  setNewPurchaseName("");
                  setNewPurchaseSalePrice("");
                  setInvMsg("");
                  setFormMsg("");
                }}
                className={
                  "mini-acc-chip " + (selectedAccount === acc ? "mini-acc-chip-active" : "")
                }
              >
                {acc}
              </button>
            ))}
          </div>

          <div className="right-brand-mini">
            <div>
              <div className="mini-title">حساب</div>
              <div className="mini-sub">{selectedAccount}</div>
            </div>
            <button type="button" onClick={() => setScreen("lock")} className="lock-chip-btn">
              قفل
            </button>
          </div>
        </div>

        <div className="camera-banner">
          <label className="camera-banner-label">
            <span className="camera-icon">📷</span>
            <span className="camera-text-wrap">
              <strong>تصوير دفتر اليوميات</strong>
              <small>تعبئة الحقول تلقائياً من صورة الدفتر</small>
            </span>
            <span className="camera-arrow">‹</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCameraChange}
              className="hidden-input"
            />
          </label>

          {journalPhoto && (
            <div className="journal-preview">
              <img src={journalPhoto} alt="دفتر اليوميات" className="journal-img" />
              <div className="journal-caption">
                <span>{journalPhotoName || "صورة الدفتر"}</span>
                <button
                  type="button"
                  onClick={() => {
                    setJournalPhoto("");
                    setJournalPhotoName("");
                  }}
                  className="remove-photo-btn"
                >
                  إزالة
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="nav-bar-5">
          <button
            type="button"
            onClick={() => switchTab("inventory")}
            className={"tab-5 " + (screen === "inventory" ? "tab-5-active" : "")}
          >
            الجرد
          </button>
          <button
            type="button"
            onClick={() => switchTab("sale")}
            className={"tab-5 " + (screen === "sale" ? "tab-5-active" : "")}
          >
            بيع
          </button>
          <button
            type="button"
            onClick={() => switchTab("purchase")}
            className={"tab-5 " + (screen === "purchase" ? "tab-5-active" : "")}
          >
            شراء
          </button>
          <button
            type="button"
            onClick={() => switchTab("expense")}
            className={"tab-5 " + (screen === "expense" ? "tab-5-active" : "")}
          >
            مصروف
          </button>
          <button
            type="button"
            onClick={() => switchTab("summary")}
            className={"tab-5 " + (screen === "summary" ? "tab-5-active" : "")}
          >
            الملخص
          </button>
        </div>

        {formMsg && <div className="info-msg">{formMsg}</div>}

        {screen === "inventory" && (
          <div className="inventory-section">
            <div className="inventory-header-card">
              <div>
                <div className="panel-title">جرد {selectedAccount}</div>
                <div className="panel-sub">
                  {currentProducts.length} أصناف · {totalInventoryPieces} قطعة إجمالية
                </div>
              </div>
              <span className="inv-count-pill">{filteredInventory.length} ظاهر</span>
            </div>

            <div className="inv-search-box">
              <span className="inv-search-icon">🔍</span>
              <input
                type="text"
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                placeholder="ابحث عن صنف... مثلاً: بجامة قطن فليس"
                className="inv-search-input"
              />
              {inventorySearch && (
                <button
                  type="button"
                  onClick={() => setInventorySearch("")}
                  className="inv-clear-btn"
                >
                  ×
                </button>
              )}
            </div>

            <form onSubmit={handleSaveProduct} className="soft-panel inv-form-card">
              <div className="row-between">
                <span className="panel-title">
                  {editingProductId ? "تعديل صنف" : "إضافة صنف جديد"}
                </span>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="del-link-btn"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>

              <input
                type="text"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="اسم الصنف (مثال: بجامة قطن فليس)"
                className="soft-input top-sm"
              />

              <div className="inv-three-grid top-sm">
                <div>
                  <label className="inv-mini-label">الكمية</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    placeholder="0"
                    className="soft-input"
                  />
                </div>
                <div>
                  <label className="inv-mini-label">التكلفة</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={prodCost}
                    onChange={(e) => setProdCost(e.target.value)}
                    placeholder="0.00"
                    className="soft-input"
                  />
                </div>
                <div>
                  <label className="inv-mini-label">سعر البيع</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="0.00"
                    className="soft-input"
                  />
                </div>
              </div>

              <button type="submit" className="primary-dark-btn top-sm">
                {editingProductId ? "حفظ التعديلات" : "إضافة إلى الجرد"}
              </button>
            </form>

            {invMsg && <div className="info-msg">{invMsg}</div>}

            <div className="entries-stack top-sm">
              {filteredInventory.length === 0 ? (
                <div className="empty-inventory-box">
                  <div className="empty-inv-title">
                    {inventorySearch.trim()
                      ? 'لا يوجد صنف يطابق البحث "' + inventorySearch.trim() + '"'
                      : selectedAccount + " مصفّر حالياً"}
                  </div>
                  <div className="panel-sub">
                    {inventorySearch.trim()
                      ? "جرّب كلمة بحث أخرى أو امسح البحث لعرض جميع الأصناف."
                      : "أضف أصنافك الأولى من النموذج بالأعلى وسيتم حفظها تلقائياً."}
                  </div>
                </div>
              ) : (
                filteredInventory.map((item) => (
                  <div key={item.id} className="inv-item-card">
                    <div className="row-between">
                      <div>
                        <div className="inv-item-name">{item.name}</div>
                        <div className="panel-sub">
                          تكلفة: ${Number(item.cost || 0).toFixed(2)} · بيع: $
                          {Number(item.price || 0).toFixed(2)}
                        </div>
                      </div>
                      <div className="inv-qty-badge">{Number(item.stock || 0)} قطعة</div>
                    </div>

                    <div className="inv-item-actions top-xs">
                      <div className="stepper-sm">
                        <button
                          type="button"
                          onClick={() => handleQuickStockStep(item.id, -1)}
                          className="step-btn-sm"
                        >
                          -
                        </button>
                        <span className="step-val-sm">{Number(item.stock || 0)}</span>
                        <button
                          type="button"
                          onClick={() => handleQuickStockStep(item.id, 1)}
                          className="step-btn-sm"
                        >
                          +
                        </button>
                      </div>

                      <div className="inv-crud-btns">
                        <button
                          type="button"
                          onClick={() => handleStartEditProduct(item)}
                          className="inv-edit-btn"
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(item.id)}
                          className="del-link-btn"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {screen === "sale" && (
          <div>
            <div className="block-label">الصنف / المنتج ({selectedAccount})</div>
            {currentProducts.length === 0 ? (
              <div className="empty-inventory-box">
                <div className="empty-inv-title">لا توجد أصناف في {selectedAccount}</div>
                <button
                  type="button"
                  onClick={() => switchTab("inventory")}
                  className="dark-small-btn top-sm"
                >
                  إضافة صنف في الجرد
                </button>
              </div>
            ) : (
              <>
                <div className="soft-panel">
                  <select
                    value={safeIndex}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="select-clean"
                  >
                    {currentProducts.map((p, idx) => (
                      <option key={p.id} value={idx}>
                        {p.name} ({p.stock} متوفر)
                      </option>
                    ))}
                  </select>
                  <div className="stock-meta">
                    <span className="avail-tag">{currentProduct.stock} متوفر</span>
                    <span>التكلفة ${Number(currentProduct.cost || 0).toFixed(2)}</span>
                  </div>
                </div>

                <div className="soft-panel row-between">
                  <div>
                    <div className="panel-title">الكمية</div>
                    <div className="panel-sub">عدد الوحدات</div>
                  </div>
                  <div className="stepper">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, Number(q) - 1))}
                      className="step-btn"
                    >
                      -
                    </button>
                    <span className="step-val">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Number(q) + 1)}
                      className="step-btn"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="soft-panel row-between">
                  <span className="panel-title">سعر الوحدة</span>
                  <input
                    type="number"
                    step="0.5"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="num-input-box"
                  />
                </div>

                <div className="soft-panel">
                  <div className="row-between">
                    <span className="panel-title">ملاحظة</span>
                    <span className="opt-tag">اختياري</span>
                  </div>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="اسم العميل، رقم الإيصال، أو ملاحظة..."
                    className="soft-input top-sm"
                  />
                </div>

                <div className="live-summary-card">
                  <div className="row-between">
                    <span className="muted-light">الملخص المباشر</span>
                    <span className="margin-chip">يخصم من الجرد</span>
                  </div>
                  <div className="row-between top-sm">
                    <span>المبلغ الإجمالي</span>
                    <strong className="big-money">${saleTotal}</strong>
                  </div>
                  <div className="row-between top-xs">
                    <span className="muted-light">الربح التقديري</span>
                    <span className="green-gain">+${saleEstProfit}</span>
                  </div>
                </div>

                <button type="button" onClick={handleSaveSale} className="primary-dark-btn">
                  حفظ الفاتورة
                </button>
              </>
            )}
          </div>
        )}

        {screen === "purchase" && (
          <div>
            <div className="row-between" style={{ marginBottom: "8px" }}>
              <span className="block-label" style={{ marginBottom: 0 }}>
                الصنف / المنتج ({selectedAccount})
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsNewPurchaseItem((v) => !v);
                  setFormMsg("");
                }}
                className="mini-acc-chip mini-acc-chip-active"
              >
                {isNewPurchaseItem ? "اختيار من الأصناف الحالية" : "+ صنف جديد"}
              </button>
            </div>

            {isNewPurchaseItem ? (
              <div className="soft-panel">
                <div className="panel-title" style={{ marginBottom: "8px" }}>
                  بيانات الصنف الجديد
                </div>
                <input
                  type="text"
                  value={newPurchaseName}
                  onChange={(e) => setNewPurchaseName(e.target.value)}
                  placeholder="اسم الصنف الجديد (مثلاً: كنزة قطن شتوية)"
                  className="soft-input"
                />
                <div className="inv-three-grid top-sm" style={{ gridTemplateColumns: "1fr" }}>
                  <div>
                    <label className="inv-mini-label">سعر البيع المقترح (اختياري)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={newPurchaseSalePrice}
                      onChange={(e) => setNewPurchaseSalePrice(e.target.value)}
                      placeholder="0.00"
                      className="soft-input"
                    />
                  </div>
                </div>
                <div className="stock-meta top-sm">
                  <span className="avail-tag">مخزون البداية: {Math.max(1, Number(qty) || 1)}</span>
                  <span>سيُضاف إلى {selectedAccount}</span>
                </div>
              </div>
            ) : currentProducts.length === 0 ? (
              <div className="empty-inventory-box">
                <div className="empty-inv-title">لا توجد أصناف في {selectedAccount}</div>
                <div className="panel-sub">
                  فيكي تضيفي صنف جديد مباشرةً من زر "+ صنف جديد" بالأعلى أو من واجهة الجرد.
                </div>
              </div>
            ) : (
              <div className="soft-panel">
                <select
                  value={safeIndex}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="select-clean"
                >
                  {currentProducts.map((p, idx) => (
                    <option key={p.id} value={idx}>
                      {p.name} ({p.stock} متوفر)
                    </option>
                  ))}
                </select>
                <div className="stock-meta">
                  <span className="avail-tag">{currentProduct.stock} متوفر</span>
                  <span>المخزون بعد الإضافة: {nextStock}</span>
                </div>
              </div>
            )}

            <div className="soft-panel row-between">
              <div>
                <div className="panel-title">الكمية</div>
                <div className="panel-sub">عدد الوحدات المشتراة</div>
              </div>
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, Number(q) - 1))}
                  className="step-btn"
                >
                  -
                </button>
                <span className="step-val">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Number(q) + 1)}
                  className="step-btn"
                >
                  +
                </button>
              </div>
            </div>

            <div className="soft-panel row-between">
              <span className="panel-title">تكلفة الوحدة</span>
              <input
                type="number"
                step="0.5"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="num-input-box"
              />
            </div>

            <div className="soft-panel">
              <div className="row-between">
                <span className="panel-title">ملاحظة</span>
                <span className="opt-tag">اختياري</span>
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="اسم المورد أو رقم الفاتورة..."
                className="soft-input top-sm"
              />
            </div>

            <div className="live-summary-card">
              <div className="row-between">
                <span className="muted-light">الملخص المباشر</span>
                <span className="margin-chip">
                  {isNewPurchaseItem ? "يضيف صنف ويزيد الجرد" : "يزيد الجرد"}
                </span>
              </div>
              <div className="row-between top-sm">
                <span>إجمالي الشراء</span>
                <strong className="big-money">${purchaseTotal}</strong>
              </div>
            </div>

            <button type="button" onClick={handleSavePurchase} className="primary-dark-btn">
              حفظ الشراء
            </button>
          </div>
        )}

        {screen === "expense" && (
          <div>
            <div className="soft-panel">
              <div className="panel-title">نوع المصروف</div>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value)}
                className="select-clean top-sm"
              >
                <option value="كهرباء">كهرباء</option>
                <option value="إيجار">إيجار</option>
                <option value="نقل وتوصيل">نقل وتوصيل</option>
                <option value="مستلزمات وتغليف">مستلزمات وتغليف</option>
                <option value="أخرى">أخرى</option>
              </select>
            </div>

            <div className="soft-panel row-between">
              <span className="panel-title">المبلغ</span>
              <input
                type="number"
                step="0.5"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                className="num-input-box"
              />
            </div>

            <div className="soft-panel">
              <div className="panel-title">مصدر الدفع</div>
              <select
                value={paySource}
                onChange={(e) => setPaySource(e.target.value)}
                className="select-clean top-sm"
              >
                <option value="نقداً من الصندوق">نقداً من الصندوق</option>
                <option value="تحويل بنكي">تحويل بنكي</option>
              </select>
            </div>

            <div className="soft-panel">
              <div className="row-between">
                <span className="panel-title">ملاحظة</span>
                <span className="opt-tag">اختياري</span>
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="تفاصيل إضافية للمصروف..."
                className="soft-input top-sm"
              />
            </div>

            <button type="button" onClick={handleSaveExpense} className="primary-dark-btn">
              حفظ المصروف
            </button>
          </div>
        )}

        {screen === "summary" && (
          <div>
            <div className="summary-grid">
              <div className="stat-card">
                <div className="stat-label">إجمالي المبيعات</div>
                <div className="stat-val">${totalSales.toFixed(2)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">إجمالي المشتريات</div>
                <div className="stat-val">${totalPurchases.toFixed(2)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">إجمالي المصاريف</div>
                <div className="stat-val">${totalExpenses.toFixed(2)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">صافي الربح التقديري</div>
                <div className="stat-val green-gain">${netDailyProfit.toFixed(2)}</div>
              </div>
            </div>

            <div className="filter-row top-sm">
              {["الكل", "مبيعات", "مشتريات", "مصاريف"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={"filter-chip " + (filterType === t ? "filter-chip-active" : "")}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="entries-stack top-sm">
              {filteredEntries.length === 0 ? (
                <div className="empty-inventory-box">
                  <div className="empty-inv-title">لا توجد قيود مسجلة بعد</div>
                  <div className="panel-sub">
                    أي عملية بيع أو شراء أو مصروف تسجليها ستظهر هنا فوراً.
                  </div>
                </div>
              ) : (
                filteredEntries.map((entry) => (
                  <div key={entry.id} className="entry-card">
                    <div className="row-between">
                      <div>
                        <span className="entry-kind-tag">{entry.kind}</span>
                        <div className="entry-title">{entry.title}</div>
                        <div className="panel-sub">{entry.time}</div>
                      </div>
                      <div className="entry-right">
                        <strong
                          className={
                            entry.amount >= 0 ? "green-gain" : "neg-amount"
                          }
                        >
                          {entry.amount >= 0
                            ? `+$${Number(entry.amount).toFixed(2)}`
                            : `-$${Math.abs(Number(entry.amount)).toFixed(2)}`}
                        </strong>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="del-link-btn"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}