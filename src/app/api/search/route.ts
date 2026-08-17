import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";

  if (!q.trim()) {
    return NextResponse.json([]);
  }

  try {
    const results: any[] = [];

    // 1. Search Customers
    const customers = await prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { companyName: { contains: q } },
          { phone: { contains: q } },
        ],
      },
      take: 5,
    });
    customers.forEach((c) => {
      results.push({
        id: c.id,
        title: c.name,
        subtitle: c.companyName ? `${c.companyName} | ${c.phone}` : c.phone,
        type: "customer",
        link: `/dashboard/customers?id=${c.id}`,
      });
    });

    // 2. Search Products
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { sku: { contains: q } },
          { brand: { contains: q } },
        ],
      },
      take: 5,
    });
    products.forEach((p) => {
      results.push({
        id: p.id,
        title: p.name,
        subtitle: `SKU: ${p.sku} | Price: ₹${p.sellingPrice} | Stock: ${p.quantity} ${p.unit}`,
        type: "product",
        link: `/dashboard/inventory?sku=${p.sku}`,
      });
    });

    // 3. Search Invoices
    const invoices = await prisma.invoice.findMany({
      where: {
        invoiceNumber: { contains: q },
      },
      include: { customer: true },
      take: 5,
    });
    invoices.forEach((inv) => {
      results.push({
        id: inv.id,
        title: inv.invoiceNumber,
        subtitle: `Client: ${inv.customer.name} | Total: ₹${inv.total} | Status: ${inv.status}`,
        type: "invoice",
        link: `/dashboard/billing?id=${inv.id}`,
      });
    });

    // 4. Search Suppliers
    const suppliers = await prisma.supplier.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { companyName: { contains: q } },
          { phone: { contains: q } },
        ],
      },
      take: 5,
    });
    suppliers.forEach((s) => {
      results.push({
        id: s.id,
        title: s.name,
        subtitle: s.companyName ? `${s.companyName} | ${s.phone}` : s.phone,
        type: "supplier",
        link: `/dashboard/purchases?supplierId=${s.id}`,
      });
    });

    // 5. Search Employees (Blocked for basic employees)
    if (session.role !== "EMPLOYEE") {
      const employees = await prisma.employee.findMany({
        where: {
          OR: [
            { name: { contains: q } },
            { email: { contains: q } },
            { designation: { contains: q } },
          ],
        },
        take: 5,
      });
      employees.forEach((emp) => {
        results.push({
          id: emp.id,
          title: emp.name,
          subtitle: `${emp.designation} | ${emp.department} | ${emp.phone}`,
          type: "employee",
          link: `/dashboard/employees?id=${emp.id}`,
        });
      });
    }

    // 6. Search Tasks
    const tasks = await prisma.task.findMany({
      where: {
        title: { contains: q },
      },
      take: 5,
    });
    tasks.forEach((t) => {
      results.push({
        id: t.id,
        title: t.title,
        subtitle: `Priority: ${t.priority} | Status: ${t.status}`,
        type: "task",
        link: `/dashboard/tasks?id=${t.id}`,
      });
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error("Global search API error:", error);
    return NextResponse.json({ error: "Failed to query index" }, { status: 500 });
  }
}
