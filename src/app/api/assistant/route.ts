import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { question } = await request.json();
    if (!question) {
      return NextResponse.json({ error: "Question is required" }, { status: 400 });
    }

    const query = question.toLowerCase().trim();
    let responseText = "";
    let dataContext: any = null;

    // Helper: format currency in Indian format
    const formatRupee = (val: number) => {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(val);
    };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    // 1. Check if query is about SALES/REVENUE THIS MONTH
    if (query.includes("sell this month") || query.includes("sales this month") || query.includes("revenue this month")) {
      const sales = await prisma.invoice.aggregate({
        where: {
          date: { gte: startOfMonth, lte: endOfMonth },
          status: { not: "CANCELLED" },
        },
        _sum: { total: true },
      });
      const totalSales = sales._sum.total || 0;
      responseText = `This month (August 2026), our total sales revenue is **${formatRupee(totalSales)}** (excluding cancelled invoices).`;
      dataContext = { totalSales };
    }
    
    // 2. TOP SELLING PRODUCT
    else if (query.includes("selling the most") || query.includes("top selling") || query.includes("popular product")) {
      const topProducts = await prisma.invoiceItem.groupBy({
        by: ["productId", "productName"],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 3,
      });

      if (topProducts.length > 0) {
        responseText = `Our top-selling products are:\n` + 
          topProducts.map((p, idx) => `${idx + 1}. **${p.productName}** (${p._sum.quantity} units sold)`).join("\n");
        dataContext = { topProducts };
      } else {
        responseText = "No sales records found to calculate the top selling product.";
      }
    }

    // 3. OUTSTANDING BALANCES / WHO OWES MOST
    else if (query.includes("owes us") || query.includes("outstanding") || query.includes("receivable") || query.includes("owe money")) {
      const debtors = await prisma.invoice.groupBy({
        by: ["customerId"],
        where: { balanceDue: { gt: 0 } },
        _sum: { balanceDue: true },
        orderBy: { _sum: { balanceDue: "desc" } },
        take: 5,
      });

      if (debtors.length > 0) {
        const customerIds = debtors.map(d => d.customerId);
        const customersInfo = await prisma.customer.findMany({
          where: { id: { in: customerIds } },
        });

        responseText = "Here are the top customers with outstanding balances:\n" +
          debtors.map((d, idx) => {
            const cust = customersInfo.find(c => c.id === d.customerId);
            return `${idx + 1}. **${cust?.name || "Unknown"}** (${cust?.companyName || "N/A"}) - owes **${formatRupee(d._sum.balanceDue || 0)}**`;
          }).join("\n");
        dataContext = { debtors };
      } else {
        responseText = "All invoices are fully settled! No outstanding payments from customers.";
      }
    }

    // 4. LOW STOCK ITEMS
    else if (query.includes("low in stock") || query.includes("low stock") || query.includes("stock warning")) {
      const lowStock = await prisma.product.findMany({
        where: {
          quantity: { lte: prisma.product.fields.minStockLevel },
        },
        select: { sku: true, name: true, quantity: true, minStockLevel: true, unit: true },
      });

      if (lowStock.length > 0) {
        responseText = `There are **${lowStock.length}** items currently low in stock:\n` +
          lowStock.map(p => `- **${p.name}** (${p.sku}): **${p.quantity}** ${p.unit} remaining (Min limit: ${p.minStockLevel})`).join("\n");
        dataContext = { lowStock };
      } else {
        responseText = "All products are well-stocked! No low stock warnings.";
      }
    }

    // 5. SALARY / PAYROLL FOR THIS MONTH
    else if (query.includes("salary") || query.includes("payroll") || query.includes("salaries")) {
      const employeesCount = await prisma.employee.count({ where: { status: "ACTIVE" } });
      const salariesSum = await prisma.employee.aggregate({
        where: { status: "ACTIVE" },
        _sum: { salary: true },
      });
      const totalSalary = salariesSum._sum.salary || 0;
      responseText = `We have **${employeesCount}** active employees. The total monthly salary liability is **${formatRupee(totalSalary)}**.`;
      dataContext = { employeesCount, totalSalary };
    }

    // 6. PROFIT LAST MONTH
    else if (query.includes("profit last month") || query.includes("earnings last month") || query.includes("net profit last month")) {
      const sales = await prisma.invoice.aggregate({
        where: { date: { gte: startOfLastMonth, lte: endOfLastMonth }, status: { not: "CANCELLED" } },
        _sum: { total: true },
      });
      const purchases = await prisma.purchase.aggregate({
        where: { date: { gte: startOfLastMonth, lte: endOfLastMonth }, status: { not: "CANCELLED" } },
        _sum: { total: true },
      });
      const expenses = await prisma.expense.aggregate({
        where: { date: { gte: startOfLastMonth, lte: endOfLastMonth } },
        _sum: { amount: true },
      });

      const totalSales = sales._sum.total || 0;
      const totalPurchases = purchases._sum.total || 0;
      const totalExpenses = expenses._sum.amount || 0;
      const netProfit = totalSales - totalPurchases - totalExpenses;

      responseText = `Financial Summary for last month (July 2026):\n` +
        `- Total Sales: **${formatRupee(totalSales)}**\n` +
        `- Total Purchases: **${formatRupee(totalPurchases)}**\n` +
        `- Total Operating Expenses: **${formatRupee(totalExpenses)}**\n` +
        `-----------------------------\n` +
        `- **Net Profit: ${formatRupee(netProfit)}**`;
      dataContext = { totalSales, totalPurchases, totalExpenses, netProfit };
    }

    // 7. SHOW TOP CUSTOMERS
    else if (query.includes("top 5 customers") || query.includes("top customers") || query.includes("best customer")) {
      const topCust = await prisma.invoice.groupBy({
        by: ["customerId"],
        where: { status: { not: "CANCELLED" } },
        _sum: { total: true },
        orderBy: { _sum: { total: "desc" } },
        take: 5,
      });

      if (topCust.length > 0) {
        const custInfo = await prisma.customer.findMany({
          where: { id: { in: topCust.map(c => c.customerId) } },
        });

        responseText = "Here are our top 5 customers by sales volume:\n" +
          topCust.map((tc, idx) => {
            const cust = custInfo.find(c => c.id === tc.customerId);
            return `${idx + 1}. **${cust?.name || "Unknown"}** (${cust?.companyName || "N/A"}) - Total purchased: **${formatRupee(tc._sum.total || 0)}**`;
          }).join("\n");
        dataContext = { topCust };
      } else {
        responseText = "No sales invoice records found.";
      }
    }

    // 8. DEFAULT FALLBACK
    else {
      // General stats summary fallback
      const totalSalesAgg = await prisma.invoice.aggregate({ _sum: { total: true } });
      const lowStockCount = await prisma.product.count({ where: { quantity: { lte: prisma.product.fields.minStockLevel } } });
      const pendingSalaries = await prisma.salary.aggregate({ where: { status: "PENDING" }, _sum: { netSalary: true } });
      const outstandingReceivables = await prisma.invoice.aggregate({ _sum: { balanceDue: true } });

      responseText = `I can answer queries about sales, low stock, profits, salaries, or customer balances. For example, you can ask me:\n` +
        `- "How much did we sell this month?"\n` +
        `- "Which products are low in stock?"\n` +
        `- "Who owes us the most money?"\n` +
        `- "What was our profit last month?"\n` +
        `- "How much salary do we need to pay this month?"\n\n` +
        `**Quick Snapshot:**\n` +
        `- Cumulative Invoiced Sales: **${formatRupee(totalSalesAgg._sum.total || 0)}**\n` +
        `- Outstanding Receivables: **${formatRupee(outstandingReceivables._sum.balanceDue || 0)}**\n` +
        `- Low Stock Warnings: **${lowStockCount} items**\n` +
        `- Unpaid Payroll Liability: **${formatRupee(pendingSalaries._sum.netSalary || 0)}**`;
    }

    // Dynamically call Gemini if API Key is configured in environment
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const geminiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        const sysPrompt = `You are the AI Business Assistant for Apex Solutions ERP. You have read-only access to the ERP metrics.
Below is the database snapshot context relevant to the user query:
${JSON.stringify({ dataContext, querySnapshot: responseText })}

The current date/time is 2026-08-17. Respond to the user's question directly, clearly, and concisely. Keep numbers formatted in Indian Rupees (₹) using Indian numbering format (e.g. ₹1,25,000.00). Use Markdown formatting in your answer. Do not suggest editing financial records.`;

        const geminiResponse = await fetch(geminiURL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${sysPrompt}\n\nUser Question: ${question}` }]
              }
            ],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 500,
            }
          })
        });

        const json = await geminiResponse.json();
        if (json.candidates && json.candidates[0]?.content?.parts[0]?.text) {
          responseText = json.candidates[0].content.parts[0].text;
        }
      } catch (geminiError) {
        console.error("Gemini assistant error, falling back to local query:", geminiError);
      }
    }

    return NextResponse.json({ answer: responseText });
  } catch (error) {
    return NextResponse.json({ error: "Failed to process assistant request" }, { status: 500 });
  }
}
