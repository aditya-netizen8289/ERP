import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session || (session.role !== "SUPER_ADMIN" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Read all records from the database
    const branches = await prisma.branch.findMany();
    const users = await prisma.user.findMany();
    const settings = await prisma.companySettings.findMany();
    const employees = await prisma.employee.findMany();
    const attendance = await prisma.attendance.findMany();
    const leaves = await prisma.leave.findMany();
    const salary = await prisma.salary.findMany();
    const salaryPayments = await prisma.salaryPayment.findMany();
    const customers = await prisma.customer.findMany();
    const suppliers = await prisma.supplier.findMany();
    const categories = await prisma.category.findMany();
    const products = await prisma.product.findMany();
    const inventoryTransactions = await prisma.inventoryTransaction.findMany();
    const invoices = await prisma.invoice.findMany();
    const invoiceItems = await prisma.invoiceItem.findMany();
    const invoicePayments = await prisma.invoicePayment.findMany();
    const quotations = await prisma.quotation.findMany();
    const quotationItems = await prisma.quotationItem.findMany();
    const purchases = await prisma.purchase.findMany();
    const purchaseItems = await prisma.purchaseItem.findMany();
    const purchasePayments = await prisma.purchasePayment.findMany();
    const expenseCategories = await prisma.expenseCategory.findMany();
    const expenses = await prisma.expense.findMany();
    const accounts = await prisma.account.findMany();
    const ledgerEntries = await prisma.ledgerEntry.findMany();
    const tasks = await prisma.task.findMany();
    const notifications = await prisma.notification.findMany();
    const auditLogs = await prisma.auditLog.findMany();

    const backupData = {
      exportedAt: new Date().toISOString(),
      exportedBy: session.name,
      database: {
        branches,
        users,
        settings,
        employees,
        attendance,
        leaves,
        salary,
        salaryPayments,
        customers,
        suppliers,
        categories,
        products,
        inventoryTransactions,
        invoices,
        invoiceItems,
        invoicePayments,
        quotations,
        quotationItems,
        purchases,
        purchaseItems,
        purchasePayments,
        expenseCategories,
        expenses,
        accounts,
        ledgerEntries,
        tasks,
        notifications,
        auditLogs,
      },
    };

    return NextResponse.json(backupData);
  } catch (error) {
    return NextResponse.json({ error: "Failed to export backup data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized. Super Admin role required." }, { status: 401 });
  }

  try {
    const { database } = await request.json();
    if (!database) {
      return NextResponse.json({ error: "Invalid backup file structure" }, { status: 400 });
    }

    // Run cleanups and insertions in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Delete all existing records in dependency order
      await tx.auditLog.deleteMany({});
      await tx.notification.deleteMany({});
      await tx.ledgerEntry.deleteMany({});
      await tx.account.deleteMany({});
      await tx.task.deleteMany({});
      await tx.expense.deleteMany({});
      await tx.expenseCategory.deleteMany({});
      await tx.purchasePayment.deleteMany({});
      await tx.purchaseItem.deleteMany({});
      await tx.purchase.deleteMany({});
      await tx.invoicePayment.deleteMany({});
      await tx.invoiceItem.deleteMany({});
      await tx.invoice.deleteMany({});
      await tx.quotationItem.deleteMany({});
      await tx.quotation.deleteMany({});
      await tx.inventoryTransaction.deleteMany({});
      await tx.product.deleteMany({});
      await tx.category.deleteMany({});
      await tx.supplier.deleteMany({});
      await tx.customer.deleteMany({});
      await tx.salaryPayment.deleteMany({});
      await tx.salary.deleteMany({});
      await tx.leave.deleteMany({});
      await tx.attendance.deleteMany({});
      await tx.employee.deleteMany({});
      await tx.companySettings.deleteMany({});
      await tx.user.deleteMany({});
      await tx.branch.deleteMany({});

      // 2. Re-insert in order of references
      if (database.branches) {
        for (const b of database.branches) {
          await tx.branch.create({ data: b });
        }
      }
      if (database.users) {
        for (const u of database.users) {
          await tx.user.create({ data: u });
        }
      }
      if (database.settings) {
        for (const s of database.settings) {
          await tx.companySettings.create({ data: s });
        }
      }
      if (database.employees) {
        for (const e of database.employees) {
          // Parse date fields from string back to Date
          await tx.employee.create({
            data: { ...e, dateOfJoining: new Date(e.dateOfJoining) },
          });
        }
      }
      if (database.attendance) {
        for (const a of database.attendance) {
          await tx.attendance.create({
            data: { ...a, date: new Date(a.date) },
          });
        }
      }
      if (database.leaves) {
        for (const l of database.leaves) {
          await tx.leave.create({
            data: {
              ...l,
              startDate: new Date(l.startDate),
              endDate: new Date(l.endDate),
            },
          });
        }
      }
      if (database.salary) {
        for (const s of database.salary) {
          await tx.salary.create({ data: s });
        }
      }
      if (database.salaryPayments) {
        for (const sp of database.salaryPayments) {
          await tx.salaryPayment.create({
            data: { ...sp, paymentDate: new Date(sp.paymentDate) },
          });
        }
      }
      if (database.customers) {
        for (const c of database.customers) {
          await tx.customer.create({ data: c });
        }
      }
      if (database.suppliers) {
        for (const s of database.suppliers) {
          await tx.supplier.create({ data: s });
        }
      }
      if (database.categories) {
        for (const c of database.categories) {
          await tx.category.create({ data: c });
        }
      }
      if (database.products) {
        for (const p of database.products) {
          await tx.product.create({ data: p });
        }
      }
      if (database.inventoryTransactions) {
        for (const it of database.inventoryTransactions) {
          await tx.inventoryTransaction.create({
            data: { ...it, date: new Date(it.date) },
          });
        }
      }
      if (database.invoices) {
        for (const inv of database.invoices) {
          await tx.invoice.create({
            data: {
              ...inv,
              date: new Date(inv.date),
              dueDate: new Date(inv.dueDate),
            },
          });
        }
      }
      if (database.invoiceItems) {
        for (const item of database.invoiceItems) {
          await tx.invoiceItem.create({ data: item });
        }
      }
      if (database.invoicePayments) {
        for (const ip of database.invoicePayments) {
          await tx.invoicePayment.create({
            data: { ...ip, date: new Date(ip.date) },
          });
        }
      }
      if (database.quotations) {
        for (const q of database.quotations) {
          await tx.quotation.create({
            data: {
              ...q,
              date: new Date(q.date),
              validUntil: new Date(q.validUntil),
            },
          });
        }
      }
      if (database.quotationItems) {
        for (const item of database.quotationItems) {
          await tx.quotationItem.create({ data: item });
        }
      }
      if (database.purchases) {
        for (const pur of database.purchases) {
          await tx.purchase.create({
            data: { ...pur, date: new Date(pur.date) },
          });
        }
      }
      if (database.purchaseItems) {
        for (const item of database.purchaseItems) {
          await tx.purchaseItem.create({ data: item });
        }
      }
      if (database.purchasePayments) {
        for (const pp of database.purchasePayments) {
          await tx.purchasePayment.create({
            data: { ...pp, date: new Date(pp.date) },
          });
        }
      }
      if (database.expenseCategories) {
        for (const ec of database.expenseCategories) {
          await tx.expenseCategory.create({ data: ec });
        }
      }
      if (database.expenses) {
        for (const exp of database.expenses) {
          await tx.expense.create({
            data: { ...exp, date: new Date(exp.date) },
          });
        }
      }
      if (database.accounts) {
        for (const acc of database.accounts) {
          await tx.account.create({ data: acc });
        }
      }
      if (database.ledgerEntries) {
        for (const le of database.ledgerEntries) {
          await tx.ledgerEntry.create({
            data: { ...le, date: new Date(le.date) },
          });
        }
      }
      if (database.tasks) {
        for (const t of database.tasks) {
          await tx.task.create({
            data: {
              ...t,
              startDate: new Date(t.startDate),
              dueDate: new Date(t.dueDate),
            },
          });
        }
      }
      if (database.notifications) {
        for (const n of database.notifications) {
          await tx.notification.create({
            data: { ...n, createdAt: new Date(n.createdAt) },
          });
        }
      }
      if (database.auditLogs) {
        for (const al of database.auditLogs) {
          await tx.auditLog.create({
            data: { ...al, createdAt: new Date(al.createdAt) },
          });
        }
      }
    });

    // Create Audit Log for Restore Action
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        userName: session.name,
        action: `Super Admin restored database backup`,
        module: "BACKUP",
      },
    });

    return NextResponse.json({ success: true, message: "Database restored successfully" });
  } catch (error: any) {
    console.error("Database restore error: ", error);
    return NextResponse.json({ error: `Failed to restore database: ${error.message}` }, { status: 500 });
  }
}
