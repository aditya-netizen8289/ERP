"use server";

import prisma from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

// Helper: Verify session and return role
async function checkAuth(allowedRoles?: string[]) {
  const session = await getSessionUser();
  if (!session) throw new Error("Unauthorized. Please log in.");
  if (session.status !== "ACTIVE") throw new Error("User account is inactive.");
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw new Error("Access denied. Insufficient permissions.");
  }
  return session;
}

// Helper: Log audit trail
async function logAudit(userId: string, userName: string, action: string, module: string, recordId?: string) {
  try {
    await prisma.auditLog.create({
      data: { userId, userName, action, module, recordId },
    });
  } catch (err) {
    console.error("Audit log creation failed:", err);
  }
}

// -------------------------------------------------------------
// BRANCHES & COMPANY SETTINGS
// -------------------------------------------------------------
export async function getBranches() {
  await checkAuth();
  return prisma.branch.findMany({ orderBy: { name: "asc" } });
}

export async function createBranch(data: { name: string; address?: string; phone?: string; email?: string }) {
  const session = await checkAuth(["SUPER_ADMIN"]);
  const branch = await prisma.branch.create({ data });
  await logAudit(session.id, session.name, `Created Branch: ${data.name}`, "SETTINGS", branch.id);
  revalidatePath("/dashboard");
  return branch;
}

export async function getCompanySettings() {
  await checkAuth();
  let settings = await prisma.companySettings.findFirst();
  if (!settings) {
    settings = await prisma.companySettings.create({
      data: {
        name: "Apex Solutions Pvt Ltd",
        invoicePrefix: "APX",
        defaultTax: 18,
        defaultDiscount: 0,
        lowStockThreshold: 5,
      },
    });
  }
  return settings;
}

export async function updateCompanySettings(id: string, data: any) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  const settings = await prisma.companySettings.update({
    where: { id },
    data,
  });
  await logAudit(session.id, session.name, `Updated Company Settings`, "SETTINGS", settings.id);
  revalidatePath("/dashboard");
  return settings;
}

// -------------------------------------------------------------
// USER MANAGEMENT
// -------------------------------------------------------------
export async function getUsers() {
  await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  return prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, status: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateUserRoleOrStatus(id: string, data: { role?: string; status?: string }) {
  const session = await checkAuth(["SUPER_ADMIN"]);
  const updated = await prisma.user.update({
    where: { id },
    data,
  });
  await logAudit(session.id, session.name, `Updated User ${updated.email} roles/status`, "USERS", updated.id);
  revalidatePath("/dashboard/settings");
  return updated;
}

// -------------------------------------------------------------
// CUSTOMER MANAGEMENT (CRM)
// -------------------------------------------------------------
export async function getCustomers() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.customer.findMany({
    include: {
      invoices: {
        select: { total: true, amountPaid: true, balanceDue: true, date: true },
      },
    },
    orderBy: { name: "asc" },
  });
}

export async function createCustomer(data: {
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  address?: string;
  taxNumber?: string;
  openingBalance?: number;
  creditLimit?: number;
  notes?: string;
  branchId: string;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  
  // Generate Customer ID
  const count = await prisma.customer.count();
  const customerId = `CUST-${String(count + 1).padStart(3, "0")}`;

  const customer = await prisma.customer.create({
    data: {
      ...data,
      customerId,
      openingBalance: data.openingBalance || 0,
      creditLimit: data.creditLimit || 0,
    },
  });

  await logAudit(session.id, session.name, `Created Customer: ${data.name} (${customerId})`, "CRM", customer.id);
  
  // Create Ledger opening entry if opening balance > 0
  if (data.openingBalance && data.openingBalance > 0) {
    const assetAccount = await prisma.account.findUnique({ where: { name: "Accounts Receivable" } });
    if (assetAccount) {
      await prisma.ledgerEntry.create({
        data: {
          accountId: assetAccount.id,
          date: new Date(),
          type: "DEBIT",
          amount: data.openingBalance,
          description: `Opening Balance for Customer ${data.name}`,
          referenceId: customer.id,
        },
      });
      await prisma.account.update({
        where: { id: assetAccount.id },
        data: { balance: { increment: data.openingBalance } },
      });
    }
  }

  revalidatePath("/dashboard/customers");
  return customer;
}

// Bulk CSV Customer Importer
export async function importCustomersBulk(customersList: any[], branchId: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  let importedCount = 0;
  
  for (const item of customersList) {
    if (!item.name || !item.phone) continue;
    const count = await prisma.customer.count();
    const customerId = `CUST-${String(count + 1).padStart(3, "0")}`;
    
    await prisma.customer.create({
      data: {
        customerId,
        name: item.name,
        companyName: item.companyName || "",
        phone: String(item.phone),
        email: item.email || "",
        address: item.address || "",
        taxNumber: item.taxNumber || "",
        openingBalance: Number(item.openingBalance) || 0,
        creditLimit: Number(item.creditLimit) || 0,
        notes: item.notes || "",
        branchId,
      },
    });
    importedCount++;
  }
  
  await logAudit(session.id, session.name, `Bulk imported ${importedCount} customers`, "CRM");
  revalidatePath("/dashboard/customers");
  return { success: true, count: importedCount };
}

// -------------------------------------------------------------
// SUPPLIER MANAGEMENT
// -------------------------------------------------------------
export async function getSuppliers() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.supplier.findMany({
    include: {
      purchases: {
        select: { total: true, paidAmount: true, balanceDue: true },
      },
    },
    orderBy: { name: "asc" },
  });
}

export async function createSupplier(data: {
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  address?: string;
  taxNumber?: string;
  openingBalance?: number;
  paymentTerms?: string;
  branchId: string;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  
  const count = await prisma.supplier.count();
  const supplierId = `SUPP-${String(count + 1).padStart(3, "0")}`;

  const supplier = await prisma.supplier.create({
    data: {
      ...data,
      supplierId,
      openingBalance: data.openingBalance || 0,
    },
  });

  await logAudit(session.id, session.name, `Created Supplier: ${data.name} (${supplierId})`, "PURCHASES", supplier.id);

  if (data.openingBalance && data.openingBalance > 0) {
    const liabilityAccount = await prisma.account.findUnique({ where: { name: "Accounts Payable" } });
    if (liabilityAccount) {
      await prisma.ledgerEntry.create({
        data: {
          accountId: liabilityAccount.id,
          date: new Date(),
          type: "CREDIT",
          amount: data.openingBalance,
          description: `Opening Balance for Supplier ${data.name}`,
          referenceId: supplier.id,
        },
      });
      await prisma.account.update({
        where: { id: liabilityAccount.id },
        data: { balance: { increment: data.openingBalance } },
      });
    }
  }

  revalidatePath("/dashboard/purchases");
  return supplier;
}

// -------------------------------------------------------------
// INVENTORY & PRODUCT MANAGEMENT
// -------------------------------------------------------------
export async function getCategories() {
  await checkAuth();
  return prisma.category.findMany({ include: { products: true }, orderBy: { name: "asc" } });
}

export async function createCategory(name: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  const category = await prisma.category.create({ data: { name } });
  await logAudit(session.id, session.name, `Created Product Category: ${name}`, "INVENTORY", category.id);
  revalidatePath("/dashboard/inventory");
  return category;
}

export async function getProducts() {
  await checkAuth();
  return prisma.product.findMany({
    include: { category: true, transactions: true },
    orderBy: { name: "asc" },
  });
}

export async function createProduct(data: {
  sku: string;
  name: string;
  categoryId: string;
  brand?: string;
  supplierId?: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  minStockLevel: number;
  tax: number;
  unit: string;
  barcode?: string;
  description?: string;
  branchId: string;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);

  // Check unique SKU
  const existing = await prisma.product.findUnique({ where: { sku: data.sku } });
  if (existing) throw new Error(`Product SKU '${data.sku}' already exists.`);

  const product = await prisma.product.create({
    data: {
      ...data,
      quantity: data.quantity || 0,
    },
  });

  await logAudit(session.id, session.name, `Created Product: ${data.name} (SKU: ${data.sku})`, "INVENTORY", product.id);

  // Stock-in transaction
  if (data.quantity > 0) {
    await prisma.inventoryTransaction.create({
      data: {
        productId: product.id,
        type: "STOCK_IN",
        quantity: data.quantity,
        notes: "Opening Stock initialization",
      },
    });
  }

  revalidatePath("/dashboard/inventory");
  return product;
}

export async function recordStockAdjustment(productId: string, type: string, quantity: number, notes: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("Product not found.");

  let newQty = product.quantity;
  if (type === "STOCK_IN" || type === "RETURN") {
    newQty += quantity;
  } else if (type === "STOCK_OUT" || type === "DAMAGE" || type === "TRANSFER") {
    newQty -= quantity;
  } else if (type === "ADJUSTMENT") {
    newQty = quantity; // Absolute adjustment
  }

  if (newQty < 0) {
    throw new Error(`Negative stock error. Product only has ${product.quantity} units, cannot deduct ${quantity}.`);
  }

  const netDiff = newQty - product.quantity;

  const updatedProduct = await prisma.product.update({
    where: { id: productId },
    data: { quantity: newQty },
  });

  await prisma.inventoryTransaction.create({
    data: {
      productId,
      type,
      quantity: Math.abs(netDiff),
      notes: notes || "Manual stock adjustment log",
    },
  });

  await logAudit(
    session.id,
    session.name,
    `Stock Adjustment for ${product.name}: ${type} of ${Math.abs(netDiff)} units (New stock: ${newQty})`,
    "INVENTORY",
    productId
  );

  // Check low stock triggers to log a system notification
  if (newQty <= product.minStockLevel) {
    const notifyMsg = `Low stock alert: Product '${product.name}' (${product.sku}) has ${newQty} ${product.unit} remaining.`;
    const exists = await prisma.notification.findFirst({
      where: { message: notifyMsg, read: false },
    });
    if (!exists) {
      await prisma.notification.create({
        data: { message: notifyMsg, type: "LOW_STOCK" },
      });
    }
  }

  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard");
  return updatedProduct;
}

// -------------------------------------------------------------
// BILLING / INVOICE MANAGEMENT
// -------------------------------------------------------------
export async function getInvoices() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.invoice.findMany({
    include: { customer: true, items: true, payments: true },
    orderBy: { date: "desc" },
  });
}

export async function createInvoice(invoiceData: {
  customerId: string;
  date: Date;
  dueDate: Date;
  discount: number;
  paymentMethod?: string;
  notes?: string;
  branchId: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    tax: number; // GST rate
  }[];
  amountPaid: number;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  // Calculate invoice numbers
  const count = await prisma.invoice.count();
  const invoiceNumber = `INV-${String(count + 1001).padStart(4, "0")}`;

  // 1. Calculations
  let subtotal = 0;
  let totalTax = 0;
  const processedItems = invoiceData.items.map((item) => {
    const itemSub = item.quantity * item.unitPrice;
    const itemDiscount = item.discount || 0;
    const taxableAmount = itemSub - itemDiscount;
    const itemTax = taxableAmount * (item.tax / 100);
    const itemTotal = taxableAmount + itemTax;
    subtotal += itemSub;
    totalTax += itemTax;
    return {
      ...item,
      total: itemTotal,
    };
  });

  const grandTotal = subtotal + totalTax - invoiceData.discount;
  const balanceDue = grandTotal - invoiceData.amountPaid;

  let status = "UNPAID";
  if (invoiceData.amountPaid >= grandTotal) {
    status = "PAID";
  } else if (invoiceData.amountPaid > 0) {
    status = "PARTIALLY_PAID";
  }

  if (new Date(invoiceData.dueDate).getTime() < Date.now() && status !== "PAID") {
    status = "OVERDUE";
  }

  // 2. Transact invoice creation
  const result = await prisma.$transaction(async (tx) => {
    // A. Create the invoice
    const inv = await tx.invoice.create({
      data: {
        invoiceNumber,
        date: new Date(invoiceData.date),
        dueDate: new Date(invoiceData.dueDate),
        customerId: invoiceData.customerId,
        subtotal,
        tax: totalTax,
        discount: invoiceData.discount,
        total: grandTotal,
        amountPaid: invoiceData.amountPaid,
        balanceDue,
        status,
        paymentMethod: invoiceData.paymentMethod || null,
        notes: invoiceData.notes || "",
        branchId: invoiceData.branchId,
      },
    });

    // B. Create Invoice Items and Deduct Inventory Stock
    for (const item of processedItems) {
      await tx.invoiceItem.create({
        data: {
          invoiceId: inv.id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          tax: item.tax,
          total: item.total,
        },
      });

      // Deduct inventory
      const prod = await tx.product.findUnique({ where: { id: item.productId } });
      if (!prod) throw new Error(`Product ID ${item.productId} not found.`);
      if (prod.quantity < item.quantity) {
        throw new Error(`Insufficient stock for '${prod.name}'. Remaining: ${prod.quantity}, requested: ${item.quantity}`);
      }

      const updatedQty = prod.quantity - item.quantity;
      await tx.product.update({
        where: { id: item.productId },
        data: { quantity: updatedQty },
      });

      // Log transaction
      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          type: "STOCK_OUT",
          quantity: item.quantity,
          referenceId: inv.id,
          notes: `Sold via invoice ${invoiceNumber}`,
        },
      });

      // Low stock notifications
      if (updatedQty <= prod.minStockLevel) {
        await tx.notification.create({
          data: {
            message: `Low stock alert: Product '${prod.name}' (${prod.sku}) has only ${updatedQty} units left.`,
            type: "LOW_STOCK",
          },
        });
      }
    }

    // C. Record Invoice Payment if amount paid > 0
    if (invoiceData.amountPaid > 0) {
      await tx.invoicePayment.create({
        data: {
          invoiceId: inv.id,
          amount: invoiceData.amountPaid,
          paymentMethod: invoiceData.paymentMethod || "CASH",
          referenceNo: "SALE-INITIAL",
        },
      });
    }

    // D. Accounting Ledger entries
    // Accounts Receivable Debit
    const accRec = await tx.account.findUnique({ where: { name: "Accounts Receivable" } });
    if (accRec) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accRec.id,
          date: new Date(invoiceData.date),
          type: "DEBIT",
          amount: grandTotal,
          referenceId: inv.id,
          description: `Sales Invoice ${invoiceNumber} created for customer.`,
        },
      });
      await tx.account.update({
        where: { id: accRec.id },
        data: { balance: { increment: grandTotal } },
      });
    }

    // Cash/Bank Debit for the paid amount
    if (invoiceData.amountPaid > 0) {
      const activeAccountName = invoiceData.paymentMethod === "CASH" ? "Cash on Hand" : "HDFC Current Account";
      const paymentAcc = await tx.account.findUnique({ where: { name: activeAccountName } });
      if (paymentAcc) {
        await tx.ledgerEntry.create({
          data: {
            accountId: paymentAcc.id,
            date: new Date(),
            type: "DEBIT",
            amount: invoiceData.amountPaid,
            referenceId: inv.id,
            description: `Payment received for Invoice ${invoiceNumber}.`,
          },
        });
        await tx.account.update({
          where: { id: paymentAcc.id },
          data: { balance: { increment: invoiceData.amountPaid } },
        });

        // Accounts Receivable Credit for payment settlement
        if (accRec) {
          await tx.ledgerEntry.create({
            data: {
              accountId: accRec.id,
              date: new Date(),
              type: "CREDIT",
              amount: invoiceData.amountPaid,
              referenceId: inv.id,
              description: `Receivable reduction on Invoice ${invoiceNumber} payment.`,
            },
          });
          await tx.account.update({
            where: { id: accRec.id },
            data: { balance: { decrement: invoiceData.amountPaid } },
          });
        }
      }
    }

    // Sales Revenue Credit
    const accRev = await tx.account.findUnique({ where: { name: "Sales Revenue" } });
    if (accRev) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accRev.id,
          date: new Date(invoiceData.date),
          type: "CREDIT",
          amount: grandTotal,
          referenceId: inv.id,
          description: `Revenue recorded from Invoice ${invoiceNumber}`,
        },
      });
      await tx.account.update({
        where: { id: accRev.id },
        data: { balance: { increment: grandTotal } },
      });
    }

    return inv;
  });

  await logAudit(session.id, session.name, `Created Sales Invoice: ${invoiceNumber}`, "BILLING", result.id);
  
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard");
  return result;
}

export async function addInvoicePayment(invoiceId: string, paymentData: { amount: number; paymentMethod: string; referenceNo?: string }) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
  });

  if (!invoice) throw new Error("Invoice not found.");
  if (paymentData.amount > invoice.balanceDue) {
    throw new Error(`Payment amount (₹${paymentData.amount}) cannot be greater than balance due (₹${invoice.balanceDue}).`);
  }

  const updatedPaid = invoice.amountPaid + paymentData.amount;
  const updatedBalance = invoice.balanceDue - paymentData.amount;
  let status = "PARTIALLY_PAID";
  if (updatedBalance <= 0) {
    status = "PAID";
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Record payment
    const payment = await tx.invoicePayment.create({
      data: {
        invoiceId,
        amount: paymentData.amount,
        paymentMethod: paymentData.paymentMethod,
        referenceNo: paymentData.referenceNo || null,
      },
    });

    // 2. Update invoice status
    await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        amountPaid: updatedPaid,
        balanceDue: updatedBalance,
        status,
        paymentMethod: paymentData.paymentMethod,
      },
    });

    // 3. General Ledger double entry entries
    const paymentAccountName = paymentData.paymentMethod === "CASH" ? "Cash on Hand" : "HDFC Current Account";
    const paymentAcc = await tx.account.findUnique({ where: { name: paymentAccountName } });
    if (paymentAcc) {
      await tx.ledgerEntry.create({
        data: {
          accountId: paymentAcc.id,
          date: new Date(),
          type: "DEBIT",
          amount: paymentData.amount,
          referenceId: invoiceId,
          description: `Invoice ${invoice.invoiceNumber} balance payment received.`,
        },
      });
      await tx.account.update({
        where: { id: paymentAcc.id },
        data: { balance: { increment: paymentData.amount } },
      });
    }

    const accRec = await tx.account.findUnique({ where: { name: "Accounts Receivable" } });
    if (accRec) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accRec.id,
          date: new Date(),
          type: "CREDIT",
          amount: paymentData.amount,
          referenceId: invoiceId,
          description: `Receivable reduction on Invoice ${invoice.invoiceNumber}.`,
        },
      });
      await tx.account.update({
        where: { id: accRec.id },
        data: { balance: { decrement: paymentData.amount } },
      });
    }

    return payment;
  });

  await logAudit(
    session.id,
    session.name,
    `Recorded payment of ₹${paymentData.amount} on invoice ${invoice.invoiceNumber}`,
    "BILLING",
    invoiceId
  );

  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard");
  return result;
}

export async function cancelInvoice(invoiceId: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });

  if (!invoice) throw new Error("Invoice not found.");
  if (invoice.status === "CANCELLED") throw new Error("Invoice is already cancelled.");

  // Check active payments, if already paid we might need to refund or manually adjust.
  // In our simplified workflow, we revert inventory stock increments back.
  const result = await prisma.$transaction(async (tx) => {
    // Revert invoice status
    const updated = await tx.invoice.update({
      where: { id: invoiceId },
      data: { status: "CANCELLED", balanceDue: 0 },
    });

    // Revert inventory stock
    for (const item of invoice.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { quantity: { increment: item.quantity } },
      });
      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          type: "RETURN",
          quantity: item.quantity,
          referenceId: invoiceId,
          notes: `Reverted stock from cancelled invoice ${invoice.invoiceNumber}`,
        },
      });
    }

    // Ledger adjustments: Debit Sales Revenue, Credit Accounts Receivable
    const accRec = await tx.account.findUnique({ where: { name: "Accounts Receivable" } });
    if (accRec) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accRec.id,
          date: new Date(),
          type: "CREDIT",
          amount: invoice.balanceDue,
          referenceId: invoiceId,
          description: `Revert outstanding balance of Cancelled Invoice ${invoice.invoiceNumber}`,
        },
      });
      await tx.account.update({
        where: { id: accRec.id },
        data: { balance: { decrement: invoice.balanceDue } },
      });
    }

    const accRev = await tx.account.findUnique({ where: { name: "Sales Revenue" } });
    if (accRev) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accRev.id,
          date: new Date(),
          type: "DEBIT",
          amount: invoice.total,
          referenceId: invoiceId,
          description: `Revenue correction for Cancelled Invoice ${invoice.invoiceNumber}`,
        },
      });
      await tx.account.update({
        where: { id: accRev.id },
        data: { balance: { decrement: invoice.total } },
      });
    }

    return updated;
  });

  await logAudit(session.id, session.name, `Cancelled Sales Invoice: ${invoice.invoiceNumber}`, "BILLING", invoiceId);

  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard");
  return result;
}

// -------------------------------------------------------------
// QUOTATIONS
// -------------------------------------------------------------
export async function getQuotations() {
  await checkAuth();
  return prisma.quotation.findMany({
    include: { customer: true, items: true },
    orderBy: { date: "desc" },
  });
}

export async function createQuotation(data: {
  customerId: string;
  date: Date;
  validUntil: Date;
  discount: number;
  notes?: string;
  branchId: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    tax: number;
  }[];
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const count = await prisma.quotation.count();
  const quotationNumber = `QTN-${String(count + 1001).padStart(4, "0")}`;

  let subtotal = 0;
  let totalTax = 0;
  const processedItems = data.items.map((item) => {
    const itemSub = item.quantity * item.unitPrice;
    const itemDiscount = item.discount || 0;
    const taxableAmount = itemSub - itemDiscount;
    const itemTax = taxableAmount * (item.tax / 100);
    const itemTotal = taxableAmount + itemTax;
    subtotal += itemSub;
    totalTax += itemTax;
    return { ...item, total: itemTotal };
  });

  const total = subtotal + totalTax - data.discount;

  const quotation = await prisma.$transaction(async (tx) => {
    const q = await tx.quotation.create({
      data: {
        quotationNumber,
        customerId: data.customerId,
        date: new Date(data.date),
        validUntil: new Date(data.validUntil),
        subtotal,
        tax: totalTax,
        discount: data.discount,
        total,
        status: "SENT",
        notes: data.notes || "",
        branchId: data.branchId,
      },
    });

    for (const item of processedItems) {
      await tx.quotationItem.create({
        data: {
          quotationId: q.id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          tax: item.tax,
          total: item.total,
        },
      });
    }

    return q;
  });

  await logAudit(session.id, session.name, `Created Quotation ${quotationNumber}`, "BILLING", quotation.id);
  revalidatePath("/dashboard/billing");
  return quotation;
}

export async function convertQuotationToInvoice(quotationId: string, amountPaid: number, paymentMethod: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const quote = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { items: true },
  });

  if (!quote) throw new Error("Quotation not found.");
  if (quote.status === "ACCEPTED") throw new Error("Quotation has already been accepted and converted.");

  // Convert using existing createInvoice code structure in a transaction
  const invoice = await createInvoice({
    customerId: quote.customerId,
    date: new Date(),
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
    discount: quote.discount,
    paymentMethod,
    notes: `Converted from Quotation ${quote.quotationNumber}. ${quote.notes || ""}`,
    branchId: quote.branchId,
    items: quote.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: item.discount,
      tax: item.tax,
    })),
    amountPaid,
  });

  // Update quote status
  await prisma.quotation.update({
    where: { id: quotationId },
    data: { status: "ACCEPTED" },
  });

  await logAudit(session.id, session.name, `Converted Quotation ${quote.quotationNumber} to Invoice ${invoice.invoiceNumber}`, "BILLING", invoice.id);
  revalidatePath("/dashboard/billing");
  return invoice;
}

// -------------------------------------------------------------
// PURCHASES MANAGEMENT
// -------------------------------------------------------------
export async function getPurchases() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.purchase.findMany({
    include: { supplier: true, items: true, payments: true },
    orderBy: { date: "desc" },
  });
}

export async function createPurchase(purchaseData: {
  supplierId: string;
  date: Date;
  discount: number;
  notes?: string;
  branchId: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    purchasePrice: number;
    discount: number;
    tax: number;
  }[];
  paidAmount: number;
  paymentMethod: string;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const count = await prisma.purchase.count();
  const purchaseNumber = `PUR-${String(count + 1001).padStart(4, "0")}`;

  let subtotal = 0;
  let totalTax = 0;
  const processedItems = purchaseData.items.map((item) => {
    const itemSub = item.quantity * item.purchasePrice;
    const itemDiscount = item.discount || 0;
    const taxableAmount = itemSub - itemDiscount;
    const itemTax = taxableAmount * (item.tax / 100);
    const itemTotal = taxableAmount + itemTax;
    subtotal += itemSub;
    totalTax += itemTax;
    return { ...item, total: itemTotal };
  });

  const grandTotal = subtotal + totalTax - purchaseData.discount;
  const balanceDue = grandTotal - purchaseData.paidAmount;

  let status = "DRAFT";
  if (purchaseData.paidAmount >= grandTotal) {
    status = "PAID";
  } else if (purchaseData.paidAmount > 0) {
    status = "PARTIALLY_PAID";
  } else {
    status = "RECEIVED";
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Create Purchase Order
    const pur = await tx.purchase.create({
      data: {
        purchaseNumber,
        supplierId: purchaseData.supplierId,
        date: new Date(purchaseData.date),
        subtotal,
        tax: totalTax,
        discount: purchaseData.discount,
        total: grandTotal,
        paidAmount: purchaseData.paidAmount,
        balanceDue,
        status,
        notes: purchaseData.notes || "",
        branchId: purchaseData.branchId,
      },
    });

    // 2. Add Purchase Items and Increment Inventory Stock
    for (const item of processedItems) {
      await tx.purchaseItem.create({
        data: {
          purchaseId: pur.id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          purchasePrice: item.purchasePrice,
          discount: item.discount,
          tax: item.tax,
          total: item.total,
        },
      });

      // Increase stock
      await tx.product.update({
        where: { id: item.productId },
        data: { quantity: { increment: item.quantity } },
      });

      // Inventory Transaction Log
      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          type: "STOCK_IN",
          quantity: item.quantity,
          referenceId: pur.id,
          notes: `Stock replenishment via purchase ${purchaseNumber}`,
        },
      });
    }

    // 3. Purchase payment
    if (purchaseData.paidAmount > 0) {
      await tx.purchasePayment.create({
        data: {
          purchaseId: pur.id,
          amount: purchaseData.paidAmount,
          paymentMethod: purchaseData.paymentMethod,
          referenceNo: "PUR-INITIAL",
        },
      });
    }

    // 4. Accounting entries
    // Operating/Asset account debit: Purchase total
    const paymentAccountName = purchaseData.paymentMethod === "CASH" ? "Cash on Hand" : "HDFC Current Account";
    const paymentAcc = await tx.account.findUnique({ where: { name: paymentAccountName } });

    const accPay = await tx.account.findUnique({ where: { name: "Accounts Payable" } });
    if (accPay) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accPay.id,
          date: new Date(purchaseData.date),
          type: "CREDIT",
          amount: grandTotal,
          referenceId: pur.id,
          description: `Accounts Payable created on purchase ${purchaseNumber}.`,
        },
      });
      await tx.account.update({
        where: { id: accPay.id },
        data: { balance: { increment: grandTotal } },
      });
    }

    // Bank Credit for payment
    if (purchaseData.paidAmount > 0 && paymentAcc) {
      await tx.ledgerEntry.create({
        data: {
          accountId: paymentAcc.id,
          date: new Date(),
          type: "CREDIT",
          amount: purchaseData.paidAmount,
          referenceId: pur.id,
          description: `Payment recorded on supplier purchase ${purchaseNumber}.`,
        },
      });
      await tx.account.update({
        where: { id: paymentAcc.id },
        data: { balance: { decrement: purchaseData.paidAmount } },
      });

      // Revert/settle accounts payable
      if (accPay) {
        await tx.ledgerEntry.create({
          data: {
            accountId: accPay.id,
            date: new Date(),
            type: "DEBIT",
            amount: purchaseData.paidAmount,
            referenceId: pur.id,
            description: `Payable reduced on purchase ${purchaseNumber} payment.`,
          },
        });
        await tx.account.update({
          where: { id: accPay.id },
          data: { balance: { decrement: purchaseData.paidAmount } },
        });
      }
    }

    // Operating expenses debit
    const accExp = await tx.account.findUnique({ where: { name: "Operating Expenses" } });
    if (accExp) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accExp.id,
          date: new Date(purchaseData.date),
          type: "DEBIT",
          amount: grandTotal,
          referenceId: pur.id,
          description: `Inventory cost debited from purchase ${purchaseNumber}`,
        },
      });
      await tx.account.update({
        where: { id: accExp.id },
        data: { balance: { increment: grandTotal } },
      });
    }

    return pur;
  });

  await logAudit(session.id, session.name, `Created Supplier Purchase: ${purchaseNumber}`, "PURCHASES", result.id);
  
  revalidatePath("/dashboard/purchases");
  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard");
  return result;
}

// -------------------------------------------------------------
// EXPENSE MANAGEMENT
// -------------------------------------------------------------
export async function getExpenseCategories() {
  await checkAuth();
  return prisma.expenseCategory.findMany({ include: { expenses: true }, orderBy: { name: "asc" } });
}

export async function createExpenseCategory(name: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  const category = await prisma.expenseCategory.create({ data: { name } });
  await logAudit(session.id, session.name, `Created Expense Category: ${name}`, "FINANCE", category.id);
  revalidatePath("/dashboard/finance");
  return category;
}

export async function getExpenses() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.expense.findMany({
    include: { category: true },
    orderBy: { date: "desc" },
  });
}

export async function createExpense(data: {
  date: Date;
  categoryId: string;
  amount: number;
  paymentMethod: string;
  paidTo: string;
  description?: string;
  receiptAttachment?: string;
  branchId: string;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const result = await prisma.$transaction(async (tx) => {
    // 1. Create expense
    const exp = await tx.expense.create({
      data: {
        ...data,
        date: new Date(data.date),
      },
      include: { category: true },
    });

    // 2. Ledger double entries
    // Operating Expenses Account Debit
    const accExp = await tx.account.findUnique({ where: { name: "Operating Expenses" } });
    if (accExp) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accExp.id,
          date: new Date(data.date),
          type: "DEBIT",
          amount: data.amount,
          referenceId: exp.id,
          description: `Operating Expense: ${exp.category.name} paid to ${data.paidTo}`,
        },
      });
      await tx.account.update({
        where: { id: accExp.id },
        data: { balance: { increment: data.amount } },
      });
    }

    // Cash/Bank Credit
    const paymentAccountName = data.paymentMethod === "CASH" ? "Cash on Hand" : "HDFC Current Account";
    const paymentAcc = await tx.account.findUnique({ where: { name: paymentAccountName } });
    if (paymentAcc) {
      await tx.ledgerEntry.create({
        data: {
          accountId: paymentAcc.id,
          date: new Date(data.date),
          type: "CREDIT",
          amount: data.amount,
          referenceId: exp.id,
          description: `Disbursement for operating expense: ${exp.category.name}`,
        },
      });
      await tx.account.update({
        where: { id: paymentAcc.id },
        data: { balance: { decrement: data.amount } },
      });
    }

    return exp;
  });

  await logAudit(session.id, session.name, `Recorded expense of ₹${data.amount} for ${result.category.name}`, "FINANCE", result.id);
  
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard");
  return result;
}

// -------------------------------------------------------------
// EMPLOYEE & PAYROLL & ATTENDANCE MANAGEMENT
// -------------------------------------------------------------
export async function getEmployees() {
  await checkAuth();
  return prisma.employee.findMany({
    include: { branch: true, attendance: true, leaves: true, salaries: true },
    orderBy: { name: "asc" },
  });
}

export async function createEmployee(data: {
  name: string;
  email: string;
  phone: string;
  address?: string;
  photo?: string;
  dateOfJoining: Date;
  department: string;
  designation: string;
  salary: number;
  bankDetails: {
    bankName: string;
    accountNo: string;
    ifsc: string;
    holderName: string;
  };
  emergencyContact: {
    name: string;
    relation: string;
    phone: string;
  };
  status?: string;
  branchId: string;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);

  const count = await prisma.employee.count();
  const employeeId = `EMP-${String(count + 1).padStart(3, "0")}`;

  const employee = await prisma.employee.create({
    data: {
      employeeId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      address: data.address || "",
      photo: data.photo || "",
      dateOfJoining: new Date(data.dateOfJoining),
      department: data.department,
      designation: data.designation,
      salary: data.salary,
      bankDetails: JSON.stringify(data.bankDetails),
      emergencyContact: JSON.stringify(data.emergencyContact),
      status: data.status || "ACTIVE",
      branchId: data.branchId,
    },
  });

  await logAudit(session.id, session.name, `Created Employee Profile ${data.name} (${employeeId})`, "EMPLOYEES", employee.id);
  
  // Also create a linked user account for the employee automatically
  const salt = bcrypt.genSaltSync(10);
  const employeeHash = bcrypt.hashSync("employee123", salt); // Default password
  await prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
      password: employeeHash,
      role: "EMPLOYEE",
      status: "ACTIVE",
    },
  });

  revalidatePath("/dashboard/employees");
  return employee;
}

export async function recordAttendance(data: { employeeId: string; date: Date; status: string; checkIn?: string; checkOut?: string }) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  
  const logDate = new Date(data.date);
  logDate.setHours(0,0,0,0);

  let workingHours = 0;
  if (data.checkIn && data.checkOut && data.status === "PRESENT") {
    const [hIn, mIn] = data.checkIn.split(":").map(Number);
    const [hOut, mOut] = data.checkOut.split(":").map(Number);
    workingHours = (hOut - hIn) + (mOut - mIn) / 60;
  } else if (data.status === "HALF_DAY") {
    workingHours = 4.0;
  }

  const attendance = await prisma.attendance.upsert({
    where: {
      employeeId_date: {
        employeeId: data.employeeId,
        date: logDate,
      },
    },
    update: {
      status: data.status,
      checkIn: data.checkIn || null,
      checkOut: data.checkOut || null,
      workingHours,
    },
    create: {
      employeeId: data.employeeId,
      date: logDate,
      status: data.status,
      checkIn: data.checkIn || null,
      checkOut: data.checkOut || null,
      workingHours,
    },
  });

  revalidatePath("/dashboard/employees");
  return attendance;
}

export async function submitLeaveRequest(data: { employeeId: string; leaveType: string; startDate: Date; endDate: Date; reason?: string }) {
  await checkAuth(); // Employees can submit their own leave
  return prisma.leave.create({
    data: {
      employeeId: data.employeeId,
      leaveType: data.leaveType,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      reason: data.reason || "",
      status: "PENDING",
    },
  });
}

export async function reviewLeaveRequest(leaveId: string, status: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  const leave = await prisma.leave.update({
    where: { id: leaveId },
    data: { status, approvedBy: session.name },
    include: { employee: true },
  });

  await logAudit(
    session.id,
    session.name,
    `Reviewed Leave Request for ${leave.employee.name} as ${status}`,
    "EMPLOYEES",
    leaveId
  );

  // If approved and date includes today, update employee status to ON_LEAVE
  if (status === "APPROVED") {
    const today = new Date();
    if (today >= leave.startDate && today <= leave.endDate) {
      await prisma.employee.update({
        where: { id: leave.employeeId },
        data: { status: "ON_LEAVE" },
      });
    }
  }

  revalidatePath("/dashboard/employees");
  revalidatePath("/dashboard");
  return leave;
}

export async function generateMonthlyPayroll(employeeId: string, month: number, year: number, salaryData: {
  allowances: number;
  bonus: number;
  overtime: number;
  commission: number;
  deduction: number;
}) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) throw new Error("Employee not found.");

  // Check if salary already exists
  const existing = await prisma.salary.findFirst({
    where: { employeeId, month, year },
  });
  if (existing) throw new Error("Salary payroll already generated for this month & year.");

  const basic = employee.salary;
  const gross = basic + salaryData.allowances + salaryData.bonus + salaryData.overtime + salaryData.commission;
  const net = gross - salaryData.deduction;

  const salary = await prisma.salary.create({
    data: {
      employeeId,
      month,
      year,
      basicSalary: basic,
      allowances: salaryData.allowances,
      bonus: salaryData.bonus,
      overtime: salaryData.overtime,
      commission: salaryData.commission,
      deduction: salaryData.deduction,
      netSalary: net,
      status: "PENDING",
    },
  });

  await logAudit(
    session.id,
    session.name,
    `Generated Payroll for ${employee.name} (${month}/${year}) Net: ₹${net}`,
    "EMPLOYEES",
    salary.id
  );

  revalidatePath("/dashboard/employees");
  return salary;
}

export async function payEmployeeSalary(salaryId: string, paymentMethod: string, referenceNo?: string) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);

  const salary = await prisma.salary.findUnique({
    where: { id: salaryId },
    include: { employee: true },
  });

  if (!salary) throw new Error("Payroll record not found.");
  if (salary.status === "PAID") throw new Error("Salary is already fully paid.");

  const result = await prisma.$transaction(async (tx) => {
    // 1. Record salary payment
    const payment = await tx.salaryPayment.create({
      data: {
        salaryId,
        amountPaid: salary.netSalary,
        paymentMethod,
        referenceNo: referenceNo || null,
      },
    });

    // 2. Update Salary Status
    await tx.salary.update({
      where: { id: salaryId },
      data: { status: "PAID" },
    });

    // 3. Create General Ledger entry & Expense trigger
    const expCat = await tx.expenseCategory.findUnique({ where: { name: "Employee Salaries" } });
    const categoryId = expCat ? expCat.id : (await tx.expenseCategory.create({ data: { name: "Employee Salaries" } })).id;

    // Create operating expense automatically
    const exp = await tx.expense.create({
      data: {
        date: new Date(),
        categoryId,
        amount: salary.netSalary,
        paymentMethod,
        paidTo: salary.employee.name,
        description: `Salary release for ${salary.employee.name} (${salary.month}/${salary.year})`,
        branchId: salary.employee.branchId,
      },
    });

    // Accounting entries: Debit Operating Expenses, Credit Bank/Cash
    const accExp = await tx.account.findUnique({ where: { name: "Operating Expenses" } });
    if (accExp) {
      await tx.ledgerEntry.create({
        data: {
          accountId: accExp.id,
          date: new Date(),
          type: "DEBIT",
          amount: salary.netSalary,
          referenceId: exp.id,
          description: `Salaries Operating Expense release for ${salary.employee.name}`,
        },
      });
      await tx.account.update({
        where: { id: accExp.id },
        data: { balance: { increment: salary.netSalary } },
      });
    }

    const bankAccountName = paymentMethod === "CASH" ? "Cash on Hand" : "HDFC Current Account";
    const paymentAcc = await tx.account.findUnique({ where: { name: bankAccountName } });
    if (paymentAcc) {
      await tx.ledgerEntry.create({
        data: {
          accountId: paymentAcc.id,
          date: new Date(),
          type: "CREDIT",
          amount: salary.netSalary,
          referenceId: exp.id,
          description: `Disbursement from bank for employee salary: ${salary.employee.name}`,
        },
      });
      await tx.account.update({
        where: { id: paymentAcc.id },
        data: { balance: { decrement: salary.netSalary } },
      });
    }

    return payment;
  });

  await logAudit(
    session.id,
    session.name,
    `Released payroll salary of ₹${salary.netSalary} to ${salary.employee.name}`,
    "EMPLOYEES",
    salaryId
  );

  revalidatePath("/dashboard/employees");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard");
  return result;
}

// -------------------------------------------------------------
// WORK / TASK MANAGEMENT
// -------------------------------------------------------------
export async function getTasks() {
  await checkAuth();
  return prisma.task.findMany({
    include: { assignedEmployee: true },
    orderBy: { dueDate: "asc" },
  });
}

export async function createTask(data: { title: string; description?: string; assignedEmployeeId: string; priority: string; startDate: Date; dueDate: Date }) {
  const session = await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  const task = await prisma.task.create({
    data: {
      ...data,
      startDate: new Date(data.startDate),
      dueDate: new Date(data.dueDate),
    },
    include: { assignedEmployee: true },
  });

  await logAudit(
    session.id,
    session.name,
    `Assigned Work Task: '${data.title}' to Employee ${task.assignedEmployee.name}`,
    "TASKS",
    task.id
  );

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return task;
}

export async function updateTaskStatus(taskId: string, status: string) {
  const session = await checkAuth(); // Employees can update status of their tasks
  const updated = await prisma.task.update({
    where: { id: taskId },
    data: { status },
  });
  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return updated;
}

// -------------------------------------------------------------
// ACCOUNTS & FINANCE
// -------------------------------------------------------------
export async function getAccounts() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.account.findMany({
    include: { ledgerEntries: { orderBy: { date: "desc" }, take: 10 } },
    orderBy: { name: "asc" },
  });
}

export async function getLedgerEntries() {
  await checkAuth(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"]);
  return prisma.ledgerEntry.findMany({
    include: { account: true },
    orderBy: { date: "desc" },
  });
}

// -------------------------------------------------------------
// AUDIT LOGS & NOTIFICATIONS
// -------------------------------------------------------------
export async function getAuditLogs() {
  await checkAuth(["SUPER_ADMIN", "ADMIN"]);
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getNotifications() {
  await checkAuth();
  return prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export async function markNotificationsAsRead() {
  await checkAuth();
  await prisma.notification.updateMany({
    where: { read: false },
    data: { read: true },
  });
  revalidatePath("/dashboard");
}
