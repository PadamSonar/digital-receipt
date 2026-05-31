import { uid } from "./format";

export function buildDemoData() {
  const now = new Date();
  const iso = (offsetDays: number, h = 12) => {
    const d = new Date(now);
    d.setDate(d.getDate() - offsetDays);
    d.setHours(h, 0, 0, 0);
    return d.toISOString();
  };

  const transactions = [
    { id: uid("tx"), type: "income", amount: 65000, category: "Salary", paymentMode: "Bank Transfer", date: iso(2, 10), note: "October salary" },
    { id: uid("tx"), type: "expense", amount: 12000, category: "Rent", paymentMode: "Bank Transfer", date: iso(2, 11), note: "Monthly rent" },
    { id: uid("tx"), type: "expense", amount: 450, category: "Food", paymentMode: "UPI", date: iso(0, 13), note: "Lunch" },
    { id: uid("tx"), type: "expense", amount: 1200, category: "Shopping", paymentMode: "Card", date: iso(1, 18), note: "Clothes" },
    { id: uid("tx"), type: "expense", amount: 320, category: "Travel", paymentMode: "UPI", date: iso(0, 9), note: "Uber" },
    { id: uid("tx"), type: "expense", amount: 199, category: "Subscription", paymentMode: "Card", date: iso(4, 8), note: "Spotify" },
    { id: uid("tx"), type: "expense", amount: 2200, category: "Bills", paymentMode: "UPI", date: iso(5, 19), note: "Electricity" },
    { id: uid("tx"), type: "expense", amount: 850, category: "Entertainment", paymentMode: "Card", date: iso(3, 21), note: "Movie night" },
    { id: uid("tx"), type: "income", amount: 8000, category: "Freelance", paymentMode: "UPI", date: iso(6, 15), note: "Logo design" },
    { id: uid("tx"), type: "expense", amount: 600, category: "Fuel", paymentMode: "Card", date: iso(7, 17), note: "Petrol" },
  ];

  const y = now.getFullYear();
  const m = now.getMonth();
  const budgets = [
    {
      id: uid("bud"),
      year: y,
      month: m,
      totalBudget: 30000,
      categoryBudgets: {
        Food: 5000,
        Travel: 3000,
        Shopping: 4000,
        Bills: 4000,
        Entertainment: 2000,
      },
    },
  ];

  const due = new Date();
  due.setDate(due.getDate() + 5);
  const bills = [
    {
      id: uid("bill"),
      title: "Electricity Bill",
      amount: 2400,
      dueDate: due.toISOString(),
      repeatType: "monthly",
      isPaid: false,
      createdAt: now.toISOString(),
    },
  ];

  const target = new Date();
  target.setMonth(target.getMonth() + 6);
  const goals = [
    {
      id: uid("goal"),
      title: "New Laptop",
      targetAmount: 80000,
      currentAmount: 25000,
      targetDate: target.toISOString(),
      createdAt: now.toISOString(),
    },
  ];

  return { transactions, budgets, bills, goals };
}
