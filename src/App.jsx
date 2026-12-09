import React, { useState } from "react";
import "./App.css";

const PRODUCTS = [
  { name: "جاكيت شتوي", stock: 18, cost: 15.0, price: 24.0 },
  { name: "كنزة صوف", stock: 22, cost: 10.0, price: 17.5 },
  { name: "بنطال قماش", stock: 16, cost: 12.0, price: 19.0 },
];
export default function App() {
  const [accounts, setAccounts] = useState(["حساب المكتب", "حساب الأواعي"]);
  const [selectedAccount, setSelectedAccount] = useState("حساب المكتب");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");

  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [unlockText, setUnlockText] = useState("دخول");
  const [isEntering, setIsEntering] = useState(false);

  // "lock" | "sale" | "purchase" | "expense" | "summary"
  const [screen, setScreen] = useState("lock");
  const [filterType, setFilterType] = useState("الكل");

  const [entriesByAccount, setEntriesByAccount] = useState({
    "حساب المكتب": [
      { id: 1, kind: "بيع", title: "جاكيت شتوي (×2)", amount: 48.0, profit: 18.0, time: "11:45 ص" },
      { id: 2, kind: "مصروف", title: "كهرباء - فاتورة المحل", amount: -35.0, profit: 0, time: "10:20 ص" },
      { id: 3, kind: "شراء", title: "جاكيت شتوي (×12)", amount: -180.0, profit: 0, time: "09:30 ص" },
    ],
    "حساب الأواعي": [
      { id: 1, kind: "بيع", title: "كنزة صوف (×3)", amount: 52.5, profit: 22.5, time: "01:15 م" },
    ],
  });

  // حقول البيع والشراء
  const [selectedProductIndex, setSelectedProductIndex] = useState(0);
  const [qty, setQty] = useState(2);
  const [unitPrice, setUnitPrice] = useState(14.0);
  const [unitCost, setUnitCost] = useState(9.5);
  const [note, setNote] = useState("");

  // حقول المصروف
  const [expenseCategory, setExpenseCategory] = useState("كهرباء");
  const [expenseAmount, setExpenseAmount] = useState(35.0);
  const [paySource, setPaySource] = useState("نقداً من الصندوق");

  // كاميرا / صورة دفتر اليوميات
  const [journalPhoto, setJournalPhoto] = useState("");
  const [journalPhotoName, setJournalPhotoName] = useState("");
  const [formMsg, setFormMsg] = useState("");

  const currentEntries = entriesByAccount[selectedAccount] || [];
  const currentProduct = PRODUCTS[selectedProductIndex] || PRODUCTS[0];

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

  const handleAddAccount = () => {
    const clean = newAccountName.trim();
    if (!clean) return;
    if (!accounts.includes(clean)) {
      setAccounts((prev) => [...prev, clean]);
      setEntriesByAccount((prev) => ({ ...prev, [clean]: [] }));
    }
    setSelectedAccount(clean);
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
      setScreen("sale");
    }, 600);
  };

  const switchTab = (nextScreen) => {
    setScreen(nextScreen);
    setFormMsg("");
    setNote("");
    if (nextScreen === "sale") {
      setQty(2);
      setUnitPrice(currentProduct.price);
    } else if (nextScreen === "purchase") {
      setQty(12);
      setUnitCost(currentProduct.cost);
    } else if (nextScreen === "expense") {
      setExpenseAmount(35.0);
    }
  };

  const handleProductChange = (idx) => {
    const index = Number(idx);
    setSelectedProductIndex(index);
    const prod = PRODUCTS[index] || PRODUCTS[0];
    setUnitPrice(prod.price);
    setUnitCost(prod.cost);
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

  const handleSaveSale = () => {
    const cleanQty = Math.max(1, Number(qty) || 1);
    const cleanPrice = Math.max(0, Number(unitPrice) || 0);
    const total = cleanQty * cleanPrice;
    const profit = cleanQty * Math.max(0, cleanPrice - currentProduct.cost);

    const titleText = note.trim()
      ? currentProduct.name + " (×" + cleanQty + ") - " + note.trim()
      : currentProduct.name + " (×" + cleanQty + ")";

    addEntryToAccount({
      id: Date.now(),
      kind: "بيع",
      title: titleText,
      amount: total,
      profit: profit,
      time: "الآن",
    });

    setNote("");
    setScreen("summary");
  };

  const handleSavePurchase = () => {
    const cleanQty = Math.max(1, Number(qty) || 1);
    const cleanCost = Math.max(0, Number(unitCost) || 0);
    const total = cleanQty * cleanCost;

    const titleText = note.trim()
      ? currentProduct.name + " (×" + cleanQty + ") - " + note.trim()
      : currentProduct.name + " (×" + cleanQty + ")";

    addEntryToAccount({
      id: Date.now(),
      kind: "شراء",
      title: titleText,
      amount: -total,
      profit: 0,
      time: "الآن",
    });

    setNote("");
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
              <span className="field-label">اختر الحساب</span>
              <span className="selected-badge">المحدد: {selectedAccount}</span>
            </div>

            <div className="acc-grid">
              {accounts.map((acc) => {
                const isSel = selectedAccount === acc;
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => setSelectedAccount(acc)}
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
              + إضافة حساب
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

  const saleTotal = (Math.max(1, Number(qty) || 1) * (Number(unitPrice) || 0)).toFixed(2);
  const saleEstProfit = (
    Math.max(1, Number(qty) || 1) * Math.max(0, (Number(unitPrice) || 0) - currentProduct.cost)
  ).toFixed(2);
  const purchaseTotal = (Math.max(1, Number(qty) || 1) * (Number(unitCost) || 0)).toFixed(2);
  const nextStock = currentProduct.stock + Math.max(1, Number(qty) || 1);

  return (
    <div className="app-bg" dir="rtl">
      <div className="phone-card">
        <div className="top-meta-bar">
          <span className="date-chip">اليوم، 9 ديسمبر</span>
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

        <div className="nav-bar-4">
          <button
            type="button"
            onClick={() => switchTab("sale")}
            className={"tab-4 " + (screen === "sale" ? "tab-4-active" : "")}
          >
            بيع
          </button>
          <button
            type="button"
            onClick={() => switchTab("purchase")}
            className={"tab-4 " + (screen === "purchase" ? "tab-4-active" : "")}
          >
            شراء
          </button>
          <button
            type="button"
            onClick={() => switchTab("expense")}
            className={"tab-4 " + (screen === "expense" ? "tab-4-active" : "")}
          >
            مصروف
          </button>
          <button
            type="button"
            onClick={() => switchTab("summary")}
            className={"tab-4 " + (screen === "summary" ? "tab-4-active" : "")}
          >
            ملخص اليوم
          </button>
        </div>

        {formMsg && <div className="info-msg">{formMsg}</div>}

        {screen === "sale" && (
          <div>
            <div className="block-label">الصنف / المنتج</div>
            <div className="soft-panel">
              <select
                value={selectedProductIndex}
                onChange={(e) => handleProductChange(e.target.value)}
                className="select-clean"
              >
                {PRODUCTS.map((p, idx) => (
                  <option key={p.name} value={idx}>
                    {p.name}
                  </option>
                ))}
              </select>
              <div className="stock-meta">
                <span className="avail-tag">{currentProduct.stock} متوفر</span>
                <span>التكلفة ${currentProduct.cost.toFixed(2)}</span>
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
                <span className="margin-chip">هامش 30.0%</span>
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
          </div>
        )}

        {screen === "purchase" && (
          <div>
            <div className="block-label">الصنف / المنتج</div>
            <div className="soft-panel">
              <select
                value={selectedProductIndex}
                onChange={(e) => handleProductChange(e.target.value)}
                className="select-clean"
              >
                {PRODUCTS.map((p, idx) => (
                  <option key={p.name} value={idx}>
                    {p.name}
                  </option>
                ))}
              </select>
              <div className="stock-meta">
                <span>المخزون الحالي: {currentProduct.stock}</span>
                <span>آخر تكلفة ${currentProduct.cost.toFixed(2)}</span>
              </div>
            </div>

            <div className="soft-panel row-between">
              <div>
                <div className="panel-title">الكمية المشتراة</div>
                <div className="panel-sub">تضاف إلى المخزون</div>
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
              <span className="panel-title">تكلفة شراء الوحدة</span>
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
                <span className="panel-title">المورد / ملاحظة</span>
                <span className="opt-tag">اختياري</span>
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="اسم المورد، رقم الفاتورة، أو ملاحظة..."
                className="soft-input top-sm"
              />
            </div>

            <div className="soft-panel">
              <div className="row-between">
                <span className="panel-title">ملخص فاتورة الشراء</span>
                <span className="stock-add-chip">+{qty} للمخزون</span>
              </div>
              <div className="row-between top-sm">
                <span>إجمالي الشراء</span>
                <strong className="big-dark-money">${purchaseTotal}</strong>
              </div>
              <div className="row-between top-xs">
                <span className="panel-sub">المخزون بعد الشراء</span>
                <span className="panel-title">{nextStock} وحدة</span>
              </div>
            </div>

            <button type="button" onClick={handleSavePurchase} className="primary-dark-btn">
              حفظ فاتورة الشراء
            </button>
          </div>
        )}

        {screen === "expense" && (
          <div>
            <div className="block-label">تصنيف المصروف</div>
            <div className="cat-grid">
              {["كهرباء", "نقل", "صيانة", "أخرى"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExpenseCategory(cat)}
                  className={"cat-btn " + (expenseCategory === cat ? "cat-btn-active" : "")}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="soft-panel row-between">
              <span className="panel-title">مبلغ المصروف</span>
              <input
                type="number"
                step="1"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                className="num-input-box"
              />
            </div>

            <div className="soft-panel">
              <div className="row-between">
                <span className="panel-title">مصدر الدفع</span>
                <span className="panel-sub">يخصم من الصندوق</span>
              </div>
              <div className="pay-grid top-sm">
                {["نقداً من الصندوق", "من رأس المال"].map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setPaySource(src)}
                    className={"pay-btn " + (paySource === src ? "pay-btn-active" : "")}
                  >
                    {src}
                  </button>
                ))}
              </div>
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
                placeholder="تفاصيل المصروف، اسم المستلم، أو رقم الإيصال..."
                className="soft-input top-sm"
              />
            </div>

            <div className="soft-panel">
              <div className="row-between">
                <span className="panel-title">ملخص المصروف</span>
                <span className="cat-pill">{expenseCategory}</span>
              </div>
              <div className="row-between top-sm">
                <span>قيمة المصروف</span>
                <strong className="big-dark-money">${Number(expenseAmount || 0).toFixed(2)}</strong>
              </div>
              <div className="row-between top-xs">
                <span className="panel-sub">الأثر على صافي اليوم</span>
                <span className="red-loss">-${Number(expenseAmount || 0).toFixed(2)}</span>
              </div>
            </div>

            <button type="button" onClick={handleSaveExpense} className="primary-dark-btn">
              حفظ المصروف
            </button>
          </div>
        )}

        {screen === "summary" && (
          <div>
            <div className="dark-profit-card">
              <div className="row-between">
                <span className="muted-light">صافي ربح اليوم</span>
                <span className="margin-chip">هامش 23.1%</span>
              </div>
              <div className="hero-profit">
                {netDailyProfit >= 0 ? "+" : "-"}${Math.abs(netDailyProfit).toFixed(2)}
              </div>
              <div className="row-between top-sm">
                <span className="muted-light">الربح التقديري للمبيعات</span>
                <span className="green-gain">+${estimatedProfit.toFixed(2)}</span>
              </div>
            </div>

            <div className="soft-panel row-between">
              <div>
                <div className="panel-title">إجمالي المبيعات</div>
                <div className="panel-sub">
                  {currentEntries.filter((e) => e.kind === "بيع").length} فواتير بيع
                </div>
              </div>
              <strong className="big-dark-money">${totalSales.toFixed(2)}</strong>
            </div>

            <div className="two-stat-grid">
              <div className="soft-panel">
                <div className="panel-title">إجمالي المشتريات</div>
                <strong className="stat-val">${totalPurchases.toFixed(2)}</strong>
                <div className="panel-sub">فواتير شراء</div>
              </div>
              <div className="soft-panel">
                <div className="panel-title">إجمالي المصاريف</div>
                <strong className="stat-val">${totalExpenses.toFixed(2)}</strong>
                <div className="panel-sub">مصاريف اليوم</div>
              </div>
            </div>

            <div className="row-between top-md">
              <span className="block-label-inline">قيود اليوم</span>
              <span className="panel-sub">{filteredEntries.length} قيود</span>
            </div>

            <div className="filter-row">
              {["الكل", "مبيعات", "مشتريات", "مصاريف"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilterType(f)}
                  className={"filter-chip " + (filterType === f ? "filter-chip-active" : "")}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="entries-stack">
              {filteredEntries.map((item) => (
                <div key={item.id} className="entry-card">
                  <div className="row-between">
                    <div>
                      <span className={"kind-tag kind-" + item.kind}>{item.kind}</span>
                      <span className="entry-title">{item.title}</span>
                    </div>
                    <strong className={item.amount >= 0 ? "green-gain" : "red-loss"}>
                      {item.amount >= 0 ? "+" : "-"}${Math.abs(item.amount).toFixed(2)}
                    </strong>
                  </div>
                  <div className="row-between top-xs">
                    <span className="panel-sub">{item.time}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(item.id)}
                      className="del-link-btn"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}