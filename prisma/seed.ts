import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seeding...");

  // 1. Clean existing data in dependency order
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.ledgerEntry.deleteMany({});
  await prisma.account.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.expense.deleteMany({});
  await prisma.expenseCategory.deleteMany({});
  await prisma.purchasePayment.deleteMany({});
  await prisma.purchaseItem.deleteMany({});
  await prisma.purchase.deleteMany({});
  await prisma.invoicePayment.deleteMany({});
  await prisma.invoiceItem.deleteMany({});
  await prisma.invoice.deleteMany({});
  await prisma.quotationItem.deleteMany({});
  await prisma.quotation.deleteMany({});
  await prisma.inventoryTransaction.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.supplier.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.salaryPayment.deleteMany({});
  await prisma.salary.deleteMany({});
  await prisma.leave.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.employee.deleteMany({});
  await prisma.companySettings.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.branch.deleteMany({});

  console.log("Cleaned up existing database records.");

  // 2. Create Branches
  const mainBranch = await prisma.branch.create({
    data: {
      name: "Main Head Office",
      address: "102, Connaught Place, New Delhi, Delhi - 110001",
      phone: "+91 11 4321 8765",
      email: "delhi@apexsolutions.co.in",
    },
  });

  const mumBranch = await prisma.branch.create({
    data: {
      name: "Mumbai Branch",
      address: "405, Nariman Point, Mumbai, Maharashtra - 400021",
      phone: "+91 22 2204 1234",
      email: "mumbai@apexsolutions.co.in",
    },
  });

  console.log("Branches created successfully.");

  // 3. Create Users with Hashed Passwords
  const salt = bcrypt.genSaltSync(10);
  const adminHash = bcrypt.hashSync("admin123", salt);
  const managerHash = bcrypt.hashSync("manager123", salt);
  const accountantHash = bcrypt.hashSync("accountant123", salt);
  const employeeHash = bcrypt.hashSync("employee123", salt);

  const superAdmin = await prisma.user.create({
    data: {
      email: "admin@apex.com",
      password: adminHash,
      name: "Aditya (Super Admin)",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: "manager@apex.com",
      password: managerHash,
      name: "Rajesh Kumar",
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const accountant = await prisma.user.create({
    data: {
      email: "accountant@apex.com",
      password: accountantHash,
      name: "Priya Sharma",
      role: "ACCOUNTANT",
      status: "ACTIVE",
    },
  });

  const employeeUser = await prisma.user.create({
    data: {
      email: "employee@apex.com",
      password: employeeHash,
      name: "Amit Patel",
      role: "EMPLOYEE",
      status: "ACTIVE",
    },
  });

  console.log("Users created successfully.");

  // 4. Create Company Settings
  const companySettings = await prisma.companySettings.create({
    data: {
      name: "Apex Solutions Pvt Ltd",
      logo: "/logo.png",
      address: "Plot 42, Sector 18, Udyog Vihar, Gurugram, Haryana - 122015",
      phone: "+91 124 400 9000",
      email: "contact@apexsolutions.co.in",
      website: "www.apexsolutions.co.in",
      taxNumber: "06AAAAA1111A1Z1", // Mock GSTIN
      invoicePrefix: "APX",
      defaultTax: 18, // 18% GST standard
      defaultDiscount: 0,
      invoiceFooter: "Interest @ 18% per annum will be charged if not paid within due date.",
      salaryCycle: "MONTHLY",
      workingHours: 8,
      overtimeRules: "1.5",
      lowStockThreshold: 10,
    },
  });

  console.log("Company settings initialized.");

  // 5. Create Categories
  const catSupplies = await prisma.category.create({ data: { name: "Office Supplies" } });
  const catElectronics = await prisma.category.create({ data: { name: "Electronics" } });
  const catFurniture = await prisma.category.create({ data: { name: "Office Furniture" } });
  const catSoftware = await prisma.category.create({ data: { name: "Software Licenses" } });
  const catRawMaterials = await prisma.category.create({ data: { name: "Raw Materials" } });

  console.log("Product categories created.");

  // 6. Create Suppliers (10 suppliers)
  const suppliersData = [
    { supplierId: "SUP-001", name: "Bharat Electronics Ltd", companyName: "Bharat Electronics Ltd", phone: "9876543210", email: "sales@bharatelectronics.in", address: "Bengaluru, Karnataka", taxNumber: "29AAAAA0001A1Z1", openingBalance: 12000, paymentTerms: "NET_30", branchId: mainBranch.id },
    { supplierId: "SUP-002", name: "Hindustan Steel Suppliers", companyName: "Hindustan Steel", phone: "9876543211", email: "info@hindustansteel.co.in", address: "Jamshedpur, Jharkhand", taxNumber: "20AAAAA0002A1Z2", openingBalance: 50000, paymentTerms: "NET_15", branchId: mainBranch.id },
    { supplierId: "SUP-003", name: "Vertex Stationery & Packaging", companyName: "Vertex Stationery", phone: "9876543212", email: "orders@vertexstationery.com", address: "Noida, Uttar Pradesh", taxNumber: "09AAAAA0003A1Z3", openingBalance: 1500, paymentTerms: "CASH_ON_DELIVERY", branchId: mainBranch.id },
    { supplierId: "SUP-004", name: "Prime Tech Distributors", companyName: "Prime Tech LLC", phone: "9876543213", email: "wholesale@primetech.in", address: "Nehru Place, New Delhi", taxNumber: "07AAAAA0004A1Z4", openingBalance: 0, paymentTerms: "NET_45", branchId: mainBranch.id },
    { supplierId: "SUP-005", name: "Regal Wood Furniture", companyName: "Regal Wood", phone: "9876543214", email: "support@regalwood.co.in", address: "Kirti Nagar, New Delhi", taxNumber: "07AAAAA0005A1Z5", openingBalance: 8500, paymentTerms: "NET_30", branchId: mainBranch.id },
    { supplierId: "SUP-006", name: "Syska Solutions India", companyName: "Syska Corp", phone: "9876543215", email: "b2b@syska.in", address: "Pune, Maharashtra", taxNumber: "27AAAAA0006A1Z6", openingBalance: 22000, paymentTerms: "NET_30", branchId: mumBranch.id },
    { supplierId: "SUP-007", name: "Blue Dart Logistics", companyName: "Blue Dart Express", phone: "9876543216", email: "corporate@bluedart.com", address: "Mumbai, Maharashtra", taxNumber: "27AAAAA0007A1Z7", openingBalance: 0, paymentTerms: "NET_15", branchId: mumBranch.id },
    { supplierId: "SUP-008", name: "Apex Cleaners & Facilities", companyName: "Apex Cleaners", phone: "9876543217", email: "billing@apexcleaners.com", address: "Gwalior, Madhya Pradesh", taxNumber: "23AAAAA0008A1Z8", openingBalance: 0, paymentTerms: "NET_30", branchId: mainBranch.id },
    { supplierId: "SUP-009", name: "NTPC Energy Services", companyName: "NTPC Ltd", phone: "9876543218", email: "utility@ntpc.co.in", address: "Noida, Uttar Pradesh", taxNumber: "09AAAAA0009A1Z9", openingBalance: 0, paymentTerms: "NET_15", branchId: mainBranch.id },
    { supplierId: "SUP-010", name: "Microsoft India Licensing", companyName: "Microsoft India", phone: "9876543219", email: "licensing@microsoft.in", address: "Hyderabad, Telangana", taxNumber: "36AAAAA0010A1ZA", openingBalance: 45000, paymentTerms: "NET_60", branchId: mainBranch.id }
  ];

  const suppliers = [];
  for (const s of suppliersData) {
    const created = await prisma.supplier.create({ data: s });
    suppliers.push(created);
  }

  console.log("Suppliers created successfully.");

  // 7. Create Products (30 products)
  const productsData = [
    { sku: "ELC-LAP-01", name: "ThinkPad E14 Laptop", categoryId: catElectronics.id, brand: "Lenovo", purchasePrice: 42000, sellingPrice: 55000, quantity: 25, minStockLevel: 5, tax: 18, unit: "pcs", barcode: "8809432101", description: "Lenovo ThinkPad E14 AMD Ryzen 5, 16GB RAM, 512GB SSD", branchId: mainBranch.id, supplierId: suppliers[3].id },
    { sku: "ELC-MON-02", name: "Dell 24\" IPS Monitor", categoryId: catElectronics.id, brand: "Dell", purchasePrice: 7500, sellingPrice: 11000, quantity: 18, minStockLevel: 4, tax: 18, unit: "pcs", barcode: "8809432102", description: "Full HD 1080p, Borderless Bezel, HDMI & DisplayPort", branchId: mainBranch.id, supplierId: suppliers[3].id },
    { sku: "ELC-KEY-03", name: "Logitech MX Keys Keyboard", categoryId: catElectronics.id, brand: "Logitech", purchasePrice: 6500, sellingPrice: 9500, quantity: 3, minStockLevel: 5, tax: 18, unit: "pcs", barcode: "8809432103", description: "Advanced Wireless Illuminated Keyboard", branchId: mainBranch.id, supplierId: suppliers[0].id }, // LOW STOCK (3)
    { sku: "ELC-MOU-04", name: "Logitech MX Master 3S Mouse", categoryId: catElectronics.id, brand: "Logitech", purchasePrice: 5500, sellingPrice: 8500, quantity: 2, minStockLevel: 5, tax: 18, unit: "pcs", barcode: "8809432104", description: "Wireless Ergonomic Performance Mouse", branchId: mainBranch.id, supplierId: suppliers[0].id }, // LOW STOCK (2)
    { sku: "ELC-PRN-05", name: "HP LaserJet Pro Printer", categoryId: catElectronics.id, brand: "HP", purchasePrice: 14000, sellingPrice: 19500, quantity: 8, minStockLevel: 3, tax: 18, unit: "pcs", barcode: "8809432105", description: "Monochrome duplex laser printer", branchId: mainBranch.id, supplierId: suppliers[3].id },
    { sku: "ELC-UPS-06", name: "APC Back-UPS 1100VA", categoryId: catElectronics.id, brand: "APC", purchasePrice: 4200, sellingPrice: 6500, quantity: 12, minStockLevel: 4, tax: 18, unit: "pcs", barcode: "8809432106", description: "Line interactive UPS for home/office", branchId: mainBranch.id, supplierId: suppliers[0].id },
    { sku: "ELC-CAB-07", name: "Cat6 Ethernet Cable (10m)", categoryId: catElectronics.id, brand: "D-Link", purchasePrice: 150, sellingPrice: 450, quantity: 120, minStockLevel: 20, tax: 18, unit: "pcs", barcode: "8809432107", description: "High speed internet cable patch cord", branchId: mainBranch.id, supplierId: suppliers[0].id },
    { sku: "ELC-ROU-08", name: "TP-Link AX3000 Wi-Fi 6 Router", categoryId: catElectronics.id, brand: "TP-Link", purchasePrice: 3800, sellingPrice: 5900, quantity: 0, minStockLevel: 5, tax: 18, unit: "pcs", barcode: "8809432108", description: "Dual-Band Gigabit Wireless Router", branchId: mainBranch.id, supplierId: suppliers[3].id }, // OUT OF STOCK (0)
    { sku: "FUR-CHR-09", name: "Ergonomic Mesh Chair", categoryId: catFurniture.id, brand: "Featherlite", purchasePrice: 4800, sellingPrice: 7999, quantity: 15, minStockLevel: 3, tax: 18, unit: "pcs", barcode: "8809432109", description: "High-back mesh chair with lumbar support", branchId: mainBranch.id, supplierId: suppliers[4].id },
    { sku: "FUR-TAB-10", name: "Executive Wooden Desk", categoryId: catFurniture.id, brand: "Godrej Interio", purchasePrice: 8500, sellingPrice: 14500, quantity: 6, minStockLevel: 2, tax: 18, unit: "pcs", barcode: "8809432110", description: "Executive desk with drawer cabinet unit", branchId: mainBranch.id, supplierId: suppliers[4].id },
    { sku: "FUR-CAB-11", name: "Steel Filing Cabinet", categoryId: catFurniture.id, brand: "Godrej Interio", purchasePrice: 6200, sellingPrice: 9999, quantity: 10, minStockLevel: 2, tax: 18, unit: "pcs", barcode: "8809432111", description: "4-Drawer vertical metal filing cabinet", branchId: mainBranch.id, supplierId: suppliers[4].id },
    { sku: "FUR-SFA-12", name: "Lobby Leather Sofa (3-Seater)", categoryId: catFurniture.id, brand: "Generic", purchasePrice: 18000, sellingPrice: 28500, quantity: 4, minStockLevel: 1, tax: 18, unit: "pcs", barcode: "8809432112", description: "Black faux leather reception couch", branchId: mainBranch.id, supplierId: suppliers[4].id },
    { sku: "OFF-PEN-13", name: "Pilot V7 Hi-Tecpoint Pen (Black)", categoryId: catSupplies.id, brand: "Pilot", purchasePrice: 45, sellingPrice: 70, quantity: 350, minStockLevel: 50, tax: 12, unit: "pcs", barcode: "8809432113", description: "0.7mm liquid ink rollerball pen", branchId: mainBranch.id, supplierId: suppliers[2].id },
    { sku: "OFF-NTE-14", name: "Classmate Notebook A4 (Spiral)", categoryId: catSupplies.id, brand: "Classmate", purchasePrice: 60, sellingPrice: 95, quantity: 180, minStockLevel: 20, tax: 12, unit: "pcs", barcode: "8809432114", description: "Single line spiral bound notebook 200 pages", branchId: mainBranch.id, supplierId: suppliers[2].id },
    { sku: "OFF-PPR-15", name: "JK Easy Copier Paper A4 Bundle", categoryId: catSupplies.id, brand: "JK Paper", purchasePrice: 180, sellingPrice: 280, quantity: 80, minStockLevel: 15, tax: 12, unit: "bundle", barcode: "8809432115", description: "75 GSM multipurpose photocopy paper, 500 sheets", branchId: mainBranch.id, supplierId: suppliers[2].id },
    { sku: "OFF-FIL-16", name: "Office Ring Binder Folder", categoryId: catSupplies.id, brand: "Solo", purchasePrice: 85, sellingPrice: 140, quantity: 140, minStockLevel: 30, tax: 12, unit: "pcs", barcode: "8809432116", description: "Heavy duty cardboard lever arch file folder", branchId: mainBranch.id, supplierId: suppliers[2].id },
    { sku: "OFF-STP-17", name: "Kangaroo HP-45 Stapler", categoryId: catSupplies.id, brand: "Kangaroo", purchasePrice: 110, sellingPrice: 185, quantity: 45, minStockLevel: 10, tax: 12, unit: "pcs", barcode: "8809432117", description: "Metal body desk stapler with reload indicator", branchId: mainBranch.id, supplierId: suppliers[2].id },
    { sku: "OFF-WDB-18", name: "Magnetic Whiteboard (3x4 ft)", categoryId: catSupplies.id, brand: "Solo", purchasePrice: 1100, sellingPrice: 1899, quantity: 9, minStockLevel: 3, tax: 18, unit: "pcs", barcode: "8809432118", description: "Aluminum frame dry erase magnetic board", branchId: mainBranch.id, supplierId: suppliers[2].id },
    { sku: "RAW-ALU-19", name: "Aluminum Extrusion Profile 1m", categoryId: catRawMaterials.id, brand: "Hindalco", purchasePrice: 320, sellingPrice: 520, quantity: 400, minStockLevel: 100, tax: 18, unit: "meters", barcode: "8809432119", description: "2020 T-slot aluminum alloy profile frame", branchId: mainBranch.id, supplierId: suppliers[1].id },
    { sku: "RAW-STL-20", name: "Steel Sheet Metal (1.2mm)", categoryId: catRawMaterials.id, brand: "TATA Steel", purchasePrice: 1200, sellingPrice: 1850, quantity: 85, minStockLevel: 20, tax: 18, unit: "sheets", barcode: "8809432120", description: "Cold rolled mild steel sheet 4x8 ft", branchId: mainBranch.id, supplierId: suppliers[1].id },
    { sku: "RAW-BLT-21", name: "M6 Hex Bolt & Nut (Pack of 100)", categoryId: catRawMaterials.id, brand: "Unbrako", purchasePrice: 180, sellingPrice: 320, quantity: 250, minStockLevel: 50, tax: 18, unit: "pack", barcode: "8809432121", description: "High tensile class 8.8 hex bolt", branchId: mainBranch.id, supplierId: suppliers[1].id },
    { sku: "RAW-WIR-22", name: "Copper Wire 1.5 Sqmm Coil", categoryId: catRawMaterials.id, brand: "Polycab", purchasePrice: 850, sellingPrice: 1450, quantity: 35, minStockLevel: 10, tax: 18, unit: "coil", barcode: "8809432122", description: "Flame retardant copper electrical cable 90m", branchId: mainBranch.id, supplierId: suppliers[1].id },
    { sku: "RAW-GLU-23", name: "Industrial Epoxy Adhesive 1kg", categoryId: catRawMaterials.id, brand: "Fevicol", purchasePrice: 280, sellingPrice: 480, quantity: 60, minStockLevel: 15, tax: 18, unit: "kg", barcode: "8809432123", description: "Two-part high strength bonding epoxy", branchId: mainBranch.id, supplierId: suppliers[1].id },
    { sku: "SFT-WIN-24", name: "Windows 11 Pro Retail License", categoryId: catSoftware.id, brand: "Microsoft", purchasePrice: 9000, sellingPrice: 14500, quantity: 40, minStockLevel: 5, tax: 18, unit: "licenses", barcode: "8809432124", description: "Microsoft Windows 11 Professional Retail Key", branchId: mainBranch.id, supplierId: suppliers[9].id },
    { sku: "SFT-OFC-25", name: "Office 365 Business Standard", categoryId: catSoftware.id, brand: "Microsoft", purchasePrice: 5200, sellingPrice: 7999, quantity: 50, minStockLevel: 10, tax: 18, unit: "licenses", barcode: "8809432125", description: "1 Year subscription card for 1 user, 5 devices", branchId: mainBranch.id, supplierId: suppliers[9].id },
    { sku: "SFT-ANT-26", name: "Quick Heal Total Security 1PC", categoryId: catSoftware.id, brand: "Quick Heal", purchasePrice: 450, sellingPrice: 999, quantity: 70, minStockLevel: 15, tax: 18, unit: "licenses", barcode: "8809432126", description: "1 Year PC antivirus security software key", branchId: mainBranch.id, supplierId: suppliers[9].id },
    { sku: "ELC-LAP-M1", name: "MacBook Air M2 13\"", categoryId: catElectronics.id, brand: "Apple", purchasePrice: 78000, sellingPrice: 99900, quantity: 8, minStockLevel: 2, tax: 18, unit: "pcs", barcode: "8809432127", description: "8GB Unified Memory, 256GB SSD, Space Grey", branchId: mumBranch.id, supplierId: suppliers[5].id },
    { sku: "ELC-MON-M2", name: "LG 27\" UltraFine 4K Monitor", categoryId: catElectronics.id, brand: "LG", purchasePrice: 18000, sellingPrice: 26900, quantity: 5, minStockLevel: 2, tax: 18, unit: "pcs", barcode: "8809432128", description: "27\" UHD IPS Monitor, USB Type-C connectivity", branchId: mumBranch.id, supplierId: suppliers[5].id },
    { sku: "FUR-CHR-M3", name: "Ergonomic Leather Director Chair", categoryId: catFurniture.id, brand: "Featherlite", purchasePrice: 12500, sellingPrice: 19999, quantity: 4, minStockLevel: 1, tax: 18, unit: "pcs", barcode: "8809432129", description: "Premium genuine leather high-back office chair", branchId: mumBranch.id, supplierId: suppliers[5].id },
    { sku: "OFF-PPR-M4", name: "Century Green Copier Paper A4", categoryId: catSupplies.id, brand: "Century Paper", purchasePrice: 175, sellingPrice: 260, quantity: 150, minStockLevel: 20, tax: 12, unit: "bundle", barcode: "8809432130", description: "Eco friendly premium photocopy paper bundle", branchId: mumBranch.id, supplierId: suppliers[6].id }
  ];

  const products = [];
  for (const p of productsData) {
    const created = await prisma.product.create({ data: p });
    products.push(created);
  }

  console.log("Products initialized successfully (including low and out of stock items).");

  // 8. Create Employees (10 employees)
  const employeesData = [
    { employeeId: "EMP-001", name: "Vikas Sharma", email: "vikas@apexsolutions.co.in", phone: "9812345601", address: "Sector 45, Gurugram, Haryana", dateOfJoining: new Date("2022-03-15"), department: "Management", designation: "General Manager", salary: 95000, bankDetails: JSON.stringify({ bankName: "HDFC Bank", accountNo: "50100123456789", ifsc: "HDFC0000123", holderName: "Vikas Sharma" }), emergencyContact: JSON.stringify({ name: "Ruchi Sharma", relation: "Spouse", phone: "9812345611" }), status: "ACTIVE", branchId: mainBranch.id },
    { employeeId: "EMP-002", name: "Ananya Sen", email: "ananya@apexsolutions.co.in", phone: "9812345602", address: "Saket, New Delhi", dateOfJoining: new Date("2023-01-10"), department: "Finance", designation: "Lead Accountant", salary: 65000, bankDetails: JSON.stringify({ bankName: "ICICI Bank", accountNo: "000401234567", ifsc: "ICIC0000004", holderName: "Ananya Sen" }), emergencyContact: JSON.stringify({ name: "Subir Sen", relation: "Father", phone: "9812345612" }), status: "ACTIVE", branchId: mainBranch.id },
    { employeeId: "EMP-003", name: "Kunal Mehra", email: "kunal@apexsolutions.co.in", phone: "9812345603", address: "Dwarka, New Delhi", dateOfJoining: new Date("2023-06-01"), department: "Engineering", designation: "Software Engineer", salary: 72000, bankDetails: JSON.stringify({ bankName: "SBI", accountNo: "30012345678", ifsc: "SBIN0001234", holderName: "Kunal Mehra" }), emergencyContact: JSON.stringify({ name: "Sunita Mehra", relation: "Mother", phone: "9812345613" }), status: "ACTIVE", branchId: mainBranch.id },
    { employeeId: "EMP-004", name: "Amit Patel", email: "amit@apexsolutions.co.in", phone: "9812345604", address: "Vasant Kunj, New Delhi", dateOfJoining: new Date("2023-08-15"), department: "Sales", designation: "Sales Lead", salary: 50000, bankDetails: JSON.stringify({ bankName: "Axis Bank", accountNo: "9120100123456", ifsc: "UTIB0000123", holderName: "Amit Patel" }), emergencyContact: JSON.stringify({ name: "Dinesh Patel", relation: "Father", phone: "9812345614" }), status: "ACTIVE", branchId: mainBranch.id },
    { employeeId: "EMP-005", name: "Deepak Yadav", email: "deepak@apexsolutions.co.in", phone: "9812345605", address: "Sohna Road, Gurugram, Haryana", dateOfJoining: new Date("2024-02-01"), department: "Operations", designation: "Warehouse Supervisor", salary: 38000, bankDetails: JSON.stringify({ bankName: "Punjab National Bank", accountNo: "12340015001234", ifsc: "PUNB0123400", holderName: "Deepak Yadav" }), emergencyContact: JSON.stringify({ name: "Karan Yadav", relation: "Brother", phone: "9812345615" }), status: "ACTIVE", branchId: mainBranch.id },
    { employeeId: "EMP-006", name: "Neeta Luthra", email: "neeta@apexsolutions.co.in", phone: "9812345606", address: "Sector 56, Noida, Uttar Pradesh", dateOfJoining: new Date("2024-04-10"), department: "HR", designation: "HR Executive", salary: 42000, bankDetails: JSON.stringify({ bankName: "Kotak Mahindra Bank", accountNo: "9810123456", ifsc: "KKBK0000123", holderName: "Neeta Luthra" }), emergencyContact: JSON.stringify({ name: "Vijay Luthra", relation: "Father", phone: "9812345616" }), status: "ACTIVE", branchId: mainBranch.id },
    { employeeId: "EMP-007", name: "Rohan Das", email: "rohan@apexsolutions.co.in", phone: "9812345607", address: "Andheri East, Mumbai", dateOfJoining: new Date("2023-11-20"), department: "Sales", designation: "Business Development Executive", salary: 45000, bankDetails: JSON.stringify({ bankName: "HDFC Bank", accountNo: "50100198765432", ifsc: "HDFC0000244", holderName: "Rohan Das" }), emergencyContact: JSON.stringify({ name: "Sikha Das", relation: "Mother", phone: "9812345617" }), status: "ACTIVE", branchId: mumBranch.id },
    { employeeId: "EMP-008", name: "Suresh Pillai", email: "suresh@apexsolutions.co.in", phone: "9812345608", address: "Bandra West, Mumbai", dateOfJoining: new Date("2024-01-05"), department: "Operations", designation: "Logistics Coordinator", salary: 40000, bankDetails: JSON.stringify({ bankName: "SBI", accountNo: "31098765432", ifsc: "SBIN0000543", holderName: "Suresh Pillai" }), emergencyContact: JSON.stringify({ name: "Geetha Pillai", relation: "Spouse", phone: "9812345618" }), status: "ACTIVE", branchId: mumBranch.id },
    { employeeId: "EMP-009", name: "Kavita Rao", email: "kavita@apexsolutions.co.in", phone: "9812345609", address: "Malad, Mumbai", dateOfJoining: new Date("2024-05-15"), department: "Engineering", designation: "Junior Developer", salary: 48000, bankDetails: JSON.stringify({ bankName: "ICICI Bank", accountNo: "000409876543", ifsc: "ICIC0000004", holderName: "Kavita Rao" }), emergencyContact: JSON.stringify({ name: "Madan Rao", relation: "Father", phone: "9812345619" }), status: "ON_LEAVE", branchId: mumBranch.id },
    { employeeId: "EMP-010", name: "Tarun Gill", email: "tarun@apexsolutions.co.in", phone: "9812345610", address: "Sector 15, Gurugram, Haryana", dateOfJoining: new Date("2021-06-01"), department: "Management", designation: "Operations Director", salary: 85000, bankDetails: JSON.stringify({ bankName: "HDFC Bank", accountNo: "50100987612345", ifsc: "HDFC0000123", holderName: "Tarun Gill" }), emergencyContact: JSON.stringify({ name: "Shalini Gill", relation: "Spouse", phone: "9812345620" }), status: "INACTIVE", branchId: mainBranch.id }
  ];

  const employees = [];
  for (const e of employeesData) {
    const created = await prisma.employee.create({ data: e });
    employees.push(created);
  }

  console.log("Employees records initialized.");

  // 9. Generate Monthly Attendance for past month (July 2026) and current month (August 2026 to date)
  // For simplicity, we seed logs for last 10 days for active employees.
  const today = new Date();
  const statuses = ["PRESENT", "PRESENT", "PRESENT", "PRESENT", "PRESENT", "PRESENT", "PRESENT", "PRESENT", "HALF_DAY", "PRESENT"];
  
  for (const emp of employees) {
    if (emp.status === "INACTIVE") continue;
    // Seed attendance for the last 10 calendar days
    for (let i = 1; i <= 10; i++) {
      const logDate = new Date(today);
      logDate.setDate(today.getDate() - i);
      logDate.setHours(0,0,0,0);
      
      // Skip Sundays (0)
      if (logDate.getDay() === 0) {
        await prisma.attendance.create({
          data: {
            employeeId: emp.id,
            date: logDate,
            checkIn: null,
            checkOut: null,
            workingHours: 0,
            status: "HOLIDAY",
          }
        });
        continue;
      }
      
      const isAbsent = Math.random() < 0.05; // 5% chance absent
      const isLeave = emp.status === "ON_LEAVE" && i < 5;
      
      let status = "PRESENT";
      let checkIn: string | null = "09:00";
      let checkOut: string | null = "17:30";
      let hours = 8.5;
      
      if (isLeave) {
        status = "LEAVE";
        checkIn = null;
        checkOut = null;
        hours = 0;
      } else if (isAbsent) {
        status = "ABSENT";
        checkIn = null;
        checkOut = null;
        hours = 0;
      } else {
        const randStatus = statuses[Math.floor(Math.random() * statuses.length)];
        status = randStatus;
        if (status === "HALF_DAY") {
          checkOut = "13:30";
          hours = 4.5;
        }
      }
      
      await prisma.attendance.create({
        data: {
          employeeId: emp.id,
          date: logDate,
          checkIn,
          checkOut,
          workingHours: hours,
          status,
        }
      });
    }
  }
  console.log("Employee attendance logs populated.");

  // 10. Leaves (Sample leave requests)
  await prisma.leave.create({
    data: {
      employeeId: employees[8].id, // Kavita Rao
      leaveType: "SICK",
      startDate: new Date("2026-08-15"),
      endDate: new Date("2026-08-20"),
      reason: "Recovering from viral fever",
      status: "APPROVED",
      approvedBy: "Vikas Sharma",
    }
  });

  await prisma.leave.create({
    data: {
      employeeId: employees[2].id, // Kunal Mehra
      leaveType: "CASUAL",
      startDate: new Date("2026-08-25"),
      endDate: new Date("2026-08-27"),
      reason: "Family event out of station",
      status: "PENDING",
    }
  });

  console.log("Leave requests recorded.");

  // 11. Salaries (Populate previous month salary: July 2026)
  for (const emp of employees) {
    const isInactive = emp.status === "INACTIVE";
    const base = emp.salary;
    const allowances = Math.round(base * 0.1);
    const bonus = emp.employeeId === "EMP-004" ? 5000 : 0; // Sales bonus
    const overtime = emp.employeeId === "EMP-005" ? 2500 : 0; // Warehouse overtime
    const commission = 0;
    const deduction = 0;
    const advanceDeduction = 0;
    const loanDeduction = 0;
    const leaveDeduction = emp.employeeId === "EMP-003" ? 2000 : 0;
    const net = base + allowances + bonus + overtime + commission - deduction - advanceDeduction - loanDeduction - leaveDeduction;
    
    const salaryRec = await prisma.salary.create({
      data: {
        employeeId: emp.id,
        month: 7, // July
        year: 2026,
        basicSalary: base,
        allowances,
        bonus,
        overtime,
        commission,
        deduction,
        advanceDeduction,
        loanDeduction,
        leaveDeduction,
        netSalary: net,
        status: isInactive ? "PENDING" : "PAID",
      }
    });

    if (!isInactive) {
      await prisma.salaryPayment.create({
        data: {
          salaryId: salaryRec.id,
          amountPaid: net,
          paymentDate: new Date("2026-08-01"),
          paymentMethod: "BANK_TRANSFER",
          referenceNo: "TXN778901234",
        }
      });
    }
  }

  console.log("Employee payroll and historical payments initialized.");

  // 12. Customers (20 customers CRM data)
  const customersData = [
    { customerId: "CST-001", name: "Tata Motors Ltd", companyName: "Tata Motors", phone: "9912345001", email: "procurement@tatamotors.com", address: "Pimpri, Pune, Maharashtra", taxNumber: "27AAAAA1234A1ZA", openingBalance: 85000, creditLimit: 250000, notes: "Enterprise Account, premium client", branchId: mainBranch.id },
    { customerId: "CST-002", name: "Reliance Retail Ltd", companyName: "Reliance Retail", phone: "9912345002", email: "billing@relretail.com", address: "Ghansoli, Navi Mumbai", taxNumber: "27AAAAA1234A1ZB", openingBalance: 120000, creditLimit: 500000, notes: "Multi-branch retailer, net 30 payment cycle", branchId: mainBranch.id },
    { customerId: "CST-003", name: "Infosys Technologies", companyName: "Infosys Ltd", phone: "9912345003", email: "vendor-management@infosys.com", address: "Electronics City, Bengaluru", taxNumber: "29AAAAA1234A1ZC", openingBalance: 0, creditLimit: 150000, notes: "IT infrastructure purchase partner", branchId: mainBranch.id },
    { customerId: "CST-004", name: "Wipro Infrastructure", companyName: "Wipro Ltd", phone: "9912345004", email: "purchasing@wipro.com", address: "Sarjapur, Bengaluru", taxNumber: "29AAAAA1234A1ZD", openingBalance: 45000, creditLimit: 200000, notes: "Timely payer", branchId: mainBranch.id },
    { customerId: "CST-005", name: "Adani Power Corp", companyName: "Adani Group", phone: "9912345005", email: "finance@adani.com", address: "Ahmedabad, Gujarat", taxNumber: "24AAAAA1234A1ZE", openingBalance: 240000, creditLimit: 1000000, notes: "High volume orders", branchId: mainBranch.id },
    { customerId: "CST-006", name: "GMR Airports Ltd", companyName: "GMR Group", phone: "9912345006", email: "infra@gmrgroup.in", address: "Indira Gandhi Airport, New Delhi", taxNumber: "07AAAAA1234A1ZF", openingBalance: 0, creditLimit: 300000, notes: "Airport utilities contract customer", branchId: mainBranch.id },
    { customerId: "CST-007", name: "Godrej Industries", companyName: "Godrej Group", phone: "9912345007", email: "procure@godrej.com", address: "Vikhroli, Mumbai", taxNumber: "27AAAAA1234A1ZG", openingBalance: 15000, creditLimit: 100000, notes: "", branchId: mumBranch.id },
    { customerId: "CST-008", name: "L&T Construction", companyName: "Larsen & Toubro", phone: "9912345008", email: "constructions@larsentoubro.com", address: "Manapakkam, Chennai", taxNumber: "33AAAAA1234A1ZH", openingBalance: 95000, creditLimit: 400000, notes: "Strict validation on invoicing format required", branchId: mainBranch.id },
    { customerId: "CST-009", name: "DLF Home Developers", companyName: "DLF Limited", phone: "9912345009", email: "purchase@dlf.in", address: "DLF Phase 3, Gurugram", taxNumber: "06AAAAA1234A1ZI", openingBalance: 32000, creditLimit: 200000, notes: "", branchId: mainBranch.id },
    { customerId: "CST-010", name: "Mahindra Logistics", companyName: "Mahindra & Mahindra", phone: "9912345010", email: "ops@mahindralogistics.com", address: "Kandivali, Mumbai", taxNumber: "27AAAAA1234A1ZJ", openingBalance: 0, creditLimit: 150000, notes: "", branchId: mumBranch.id },
    { customerId: "CST-011", name: "Airtel Enterprise Services", companyName: "Bharti Airtel Ltd", phone: "9912345011", email: "enterprise@airtel.com", address: "Nelson Mandela Road, New Delhi", taxNumber: "07AAAAA1234A1ZK", openingBalance: 8800, creditLimit: 50000, notes: "", branchId: mainBranch.id },
    { customerId: "CST-012", name: "Havells India Ltd", companyName: "Havells India", phone: "9912345012", email: "dealers@havells.com", address: "Noida, Uttar Pradesh", taxNumber: "09AAAAA1234A1ZL", openingBalance: 0, creditLimit: 120000, notes: "", branchId: mainBranch.id },
    { customerId: "CST-013", name: "Haldiram Snacks Pvt Ltd", companyName: "Haldiram", phone: "9912345013", email: "purchase@haldiram.com", address: "Noida, Uttar Pradesh", taxNumber: "09AAAAA1234A1ZM", openingBalance: 12500, creditLimit: 100000, notes: "", branchId: mainBranch.id },
    { customerId: "CST-014", name: "Hindustan Unilever Ltd", companyName: "HUL", phone: "9912345014", email: "billing@hul.co.in", address: "Andheri West, Mumbai", taxNumber: "27AAAAA1234A1ZN", openingBalance: 0, creditLimit: 300000, notes: "", branchId: mumBranch.id },
    { customerId: "CST-015", name: "Maruti Suzuki India", companyName: "Maruti Suzuki", phone: "9912345015", email: "vendor.billing@maruti.co.in", address: "Palam Gurgaon Road, Gurugram", taxNumber: "06AAAAA1234A1ZO", openingBalance: 54000, creditLimit: 300000, notes: "Automotive assembly supply client", branchId: mainBranch.id },
    { customerId: "CST-016", name: "Apollo Hospitals Ltd", companyName: "Apollo Group", phone: "9912345016", email: "purchase@apollohospitals.com", address: "Greams Road, Chennai", taxNumber: "33AAAAA1234A1ZP", openingBalance: 0, creditLimit: 100000, notes: "", branchId: mainBranch.id },
    { customerId: "CST-017", name: "Britannia Industries Ltd", companyName: "Britannia", phone: "9912345017", email: "bills@britannia.co.in", address: "Kolkata, West Bengal", taxNumber: "19AAAAA1234A1ZQ", openingBalance: 24500, creditLimit: 150000, notes: "", branchId: mainBranch.id },
    { customerId: "CST-018", name: "Delhi Metro Rail Corp", companyName: "DMRC", phone: "9912345018", email: "procurement@dmrc.org", address: "Metro Bhawan, New Delhi", taxNumber: "07AAAAA1234A1ZR", openingBalance: 0, creditLimit: 500000, notes: "Semi-government client, Net-60 cycle", branchId: mainBranch.id },
    { customerId: "CST-019", name: "UltraTech Cement Ltd", companyName: "Aditya Birla Group", phone: "9912345019", email: "supplychain@ultratech.adityabirla.com", address: "Ahura Centre, Mumbai", taxNumber: "27AAAAA1234A1ZS", openingBalance: 67000, creditLimit: 250000, notes: "", branchId: mumBranch.id },
    { customerId: "CST-020", name: "Asian Paints Ltd", companyName: "Asian Paints", phone: "9912345020", email: "billing@asianpaints.com", address: "Santacruz East, Mumbai", taxNumber: "27AAAAA1234A1ZT", openingBalance: 4000, creditLimit: 100000, notes: "Reliable dealer channel", branchId: mumBranch.id }
  ];

  const customers = [];
  for (const c of customersData) {
    const created = await prisma.customer.create({ data: c });
    customers.push(created);
  }

  console.log("Customers (CRM profile cards) created.");

  // 13. Create Invoices and Invoice Payments (Sales operations)
  // Auto-calculated fields must follow business rules.
  // Invoice 1: Fully Paid Invoice
  const invoiceDate1 = new Date();
  invoiceDate1.setDate(invoiceDate1.getDate() - 15);
  const dueDate1 = new Date(invoiceDate1);
  dueDate1.setDate(invoiceDate1.getDate() + 30);
  
  const inv1 = await prisma.invoice.create({
    data: {
      invoiceNumber: "APX-2026-0001",
      date: invoiceDate1,
      dueDate: dueDate1,
      customerId: customers[0].id, // Tata Motors
      subtotal: 110000, // 2 Laptops @ 55000
      tax: 19800, // 18% GST
      discount: 5000,
      total: 124800, // Subtotal + Tax - Discount
      amountPaid: 124800,
      balanceDue: 0,
      status: "PAID",
      paymentMethod: "BANK_TRANSFER",
      notes: "Delivered to Pune assembly unit.",
      branchId: mainBranch.id,
    }
  });

  await prisma.invoiceItem.create({
    data: {
      invoiceId: inv1.id,
      productId: products[0].id, // Laptop
      productName: products[0].name,
      quantity: 2,
      unitPrice: 55000,
      discount: 5000,
      tax: 19800,
      total: 124800,
    }
  });

  await prisma.invoicePayment.create({
    data: {
      invoiceId: inv1.id,
      amount: 124800,
      date: invoiceDate1,
      paymentMethod: "BANK_TRANSFER",
      referenceNo: "BANKTXN889201",
    }
  });

  // Reduce product stock for Laptop (2)
  await prisma.product.update({
    where: { id: products[0].id },
    data: { quantity: { decrement: 2 } }
  });
  await prisma.inventoryTransaction.create({
    data: {
      productId: products[0].id,
      type: "STOCK_OUT",
      quantity: 2,
      referenceId: inv1.id,
      notes: "Invoice APX-2026-0001 sale",
    }
  });

  // Invoice 2: Partially Paid Invoice
  const invoiceDate2 = new Date();
  invoiceDate2.setDate(invoiceDate2.getDate() - 10);
  const dueDate2 = new Date(invoiceDate2);
  dueDate2.setDate(invoiceDate2.getDate() + 30);
  
  const inv2 = await prisma.invoice.create({
    data: {
      invoiceNumber: "APX-2026-0002",
      date: invoiceDate2,
      dueDate: dueDate2,
      customerId: customers[1].id, // Reliance Retail
      subtotal: 33000, // 3 Monitors @ 11000
      tax: 5940, // 18% GST
      discount: 0,
      total: 38940,
      amountPaid: 15000,
      balanceDue: 23940,
      status: "PARTIALLY_PAID",
      paymentMethod: "UPI",
      notes: "Office upgrade dispatch.",
      branchId: mainBranch.id,
    }
  });

  await prisma.invoiceItem.create({
    data: {
      invoiceId: inv2.id,
      productId: products[1].id, // Monitor
      productName: products[1].name,
      quantity: 3,
      unitPrice: 11000,
      discount: 0,
      tax: 5940,
      total: 38940,
    }
  });

  await prisma.invoicePayment.create({
    data: {
      invoiceId: inv2.id,
      amount: 15000,
      date: invoiceDate2,
      paymentMethod: "UPI",
      referenceNo: "UPI9023019280",
    }
  });

  // Reduce product stock for Monitor (3)
  await prisma.product.update({
    where: { id: products[1].id },
    data: { quantity: { decrement: 3 } }
  });
  await prisma.inventoryTransaction.create({
    data: {
      productId: products[1].id,
      type: "STOCK_OUT",
      quantity: 3,
      referenceId: inv2.id,
      notes: "Invoice APX-2026-0002 sale",
    }
  });

  // Invoice 3: Unpaid / Overdue Invoice
  const invoiceDate3 = new Date();
  invoiceDate3.setDate(invoiceDate3.getDate() - 40); // 40 days ago
  const dueDate3 = new Date(invoiceDate3);
  dueDate3.setDate(invoiceDate3.getDate() + 30); // Due 10 days ago (overdue)
  
  const inv3 = await prisma.invoice.create({
    data: {
      invoiceNumber: "APX-2026-0003",
      date: invoiceDate3,
      dueDate: dueDate3,
      customerId: customers[4].id, // Adani Power
      subtotal: 145000, // 10 licenses Windows @ 14500
      tax: 26100, // 18%
      discount: 10000,
      total: 161100,
      amountPaid: 0,
      balanceDue: 161100,
      status: "OVERDUE",
      notes: "Software delivery completed. Awaiting project approval clearance.",
      branchId: mainBranch.id,
    }
  });

  await prisma.invoiceItem.create({
    data: {
      invoiceId: inv3.id,
      productId: products[23].id, // Windows License
      productName: products[23].name,
      quantity: 10,
      unitPrice: 14500,
      discount: 10000,
      tax: 26100,
      total: 161100,
    }
  });

  // Reduce product stock for Windows 11 Licenses (10)
  await prisma.product.update({
    where: { id: products[23].id },
    data: { quantity: { decrement: 10 } }
  });
  await prisma.inventoryTransaction.create({
    data: {
      productId: products[23].id,
      type: "STOCK_OUT",
      quantity: 10,
      referenceId: inv3.id,
      notes: "Invoice APX-2026-0003 software sale",
    }
  });

  // Invoice 4: Draft Invoice
  const inv4 = await prisma.invoice.create({
    data: {
      invoiceNumber: "APX-2026-DRAFT",
      date: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      customerId: customers[7].id, // L&T
      subtotal: 28500, // 1 sofa
      tax: 5130,
      discount: 0,
      total: 33630,
      amountPaid: 0,
      balanceDue: 33630,
      status: "DRAFT",
      notes: "Draft copy for quotation review.",
      branchId: mainBranch.id,
    }
  });

  await prisma.invoiceItem.create({
    data: {
      invoiceId: inv4.id,
      productId: products[11].id, // Sofa
      productName: products[11].name,
      quantity: 1,
      unitPrice: 28500,
      discount: 0,
      tax: 5130,
      total: 33630,
    }
  });

  console.log("Sales invoices & payments (Stock decrement) fully seeded.");

  // 14. Quotations
  const qtn1 = await prisma.quotation.create({
    data: {
      quotationNumber: "QTN-2026-0001",
      customerId: customers[2].id, // Infosys
      date: new Date(),
      validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      subtotal: 57000,
      tax: 10260,
      discount: 2000,
      total: 65260,
      status: "SENT",
      notes: "Initial quote for boardroom mesh chairs and conference desks.",
      branchId: mainBranch.id,
    }
  });

  await prisma.quotationItem.create({
    data: {
      quotationId: qtn1.id,
      productId: products[8].id, // Mesh chairs
      productName: products[8].name,
      quantity: 5,
      unitPrice: 7999,
      discount: 2000,
      tax: 7199,
      total: 45194,
    }
  });

  console.log("Quotations seeded successfully.");

  // 15. Purchases (Supplier purchases, automatically increase stock)
  const purchaseDate = new Date();
  purchaseDate.setDate(purchaseDate.getDate() - 25);
  
  const pur1 = await prisma.purchase.create({
    data: {
      purchaseNumber: "PUR-2026-0001",
      supplierId: suppliers[3].id, // Prime Tech
      date: purchaseDate,
      subtotal: 42000, // 10 UPS units @ 4200 purchase
      tax: 7560,
      discount: 1000,
      total: 48560,
      paidAmount: 48560,
      balanceDue: 0,
      status: "PAID",
      notes: "Re-stock of inventory units.",
      branchId: mainBranch.id,
    }
  });

  await prisma.purchaseItem.create({
    data: {
      purchaseId: pur1.id,
      productId: products[5].id, // APC UPS
      productName: products[5].name,
      quantity: 10,
      purchasePrice: 4200,
      discount: 1000,
      tax: 7560,
      total: 48560,
    }
  });

  await prisma.purchasePayment.create({
    data: {
      purchaseId: pur1.id,
      amount: 48560,
      date: purchaseDate,
      paymentMethod: "BANK_TRANSFER",
      referenceNo: "PURTXN99018",
    }
  });

  // Increase product stock for UPS (10)
  await prisma.product.update({
    where: { id: products[5].id },
    data: { quantity: { increment: 10 } }
  });
  await prisma.inventoryTransaction.create({
    data: {
      productId: products[5].id,
      type: "STOCK_IN",
      quantity: 10,
      referenceId: pur1.id,
      notes: "Purchase order PUR-2026-0001 stock-in",
    }
  });

  console.log("Purchases & payments (Stock increment) fully seeded.");

  // 16. Expense Categories & Expenses
  const expRent = await prisma.expenseCategory.create({ data: { name: "Office Rent" } });
  const expElectricity = await prisma.expenseCategory.create({ data: { name: "Electricity" } });
  const expInternet = await prisma.expenseCategory.create({ data: { name: "Internet & Telecom" } });
  const expMarketing = await prisma.expenseCategory.create({ data: { name: "Marketing & Ads" } });
  const expSalary = await prisma.expenseCategory.create({ data: { name: "Employee Salaries" } });
  const expTravel = await prisma.expenseCategory.create({ data: { name: "Travel & Fuel" } });

  // Add some sample expenses
  await prisma.expense.create({
    data: {
      date: new Date("2026-08-01"),
      categoryId: expRent.id,
      amount: 45000,
      paymentMethod: "BANK_TRANSFER",
      paidTo: "DLF Properties Gurgaon",
      description: "August Rent for Gurgaon HQ Office.",
      branchId: mainBranch.id,
    }
  });

  await prisma.expense.create({
    data: {
      date: new Date("2026-08-05"),
      categoryId: expElectricity.id,
      amount: 12500,
      paymentMethod: "BANK_TRANSFER",
      paidTo: "Dakshin Haryana Bijli Vitran",
      description: "Gurugram office electricity bill.",
      branchId: mainBranch.id,
    }
  });

  await prisma.expense.create({
    data: {
      date: new Date("2026-08-07"),
      categoryId: expInternet.id,
      amount: 3200,
      paymentMethod: "UPI",
      paidTo: "Airtel Commercial",
      description: "100 Mbps fiber line payment.",
      branchId: mainBranch.id,
    }
  });

  await prisma.expense.create({
    data: {
      date: new Date("2026-08-10"),
      categoryId: expMarketing.id,
      amount: 25000,
      paymentMethod: "CARD",
      paidTo: "Google Ads India",
      description: "Lead generation campaign ads.",
      branchId: mainBranch.id,
    }
  });

  console.log("Expense entries recorded.");

  // 17. Accounting Accounts (Initial Setup for Double Entry ledger)
  const accCash = await prisma.account.create({ data: { name: "Cash on Hand", type: "ASSET", balance: 25000 } });
  const accBank = await prisma.account.create({ data: { name: "HDFC Current Account", type: "ASSET", balance: 850000 } });
  const accReceivables = await prisma.account.create({ data: { name: "Accounts Receivable", type: "ASSET", balance: 215000 } });
  const accPayables = await prisma.account.create({ data: { name: "Accounts Payable", type: "LIABILITY", balance: 135000 } });
  const accEquity = await prisma.account.create({ data: { name: "Owner Capital Equity", type: "EQUITY", balance: 500000 } });
  const accRevenue = await prisma.account.create({ data: { name: "Sales Revenue", type: "REVENUE", balance: 163740 } });
  const accExpense = await prisma.account.create({ data: { name: "Operating Expenses", type: "EXPENSE", balance: 85700 } });

  // Add sample ledger entries for visual balance summary
  await prisma.ledgerEntry.create({
    data: {
      accountId: accBank.id,
      date: new Date("2026-08-01"),
      type: "DEBIT",
      amount: 124800,
      referenceId: inv1.id,
      description: "Invoice APX-2026-0001 payment received from Tata Motors",
    }
  });
  await prisma.ledgerEntry.create({
    data: {
      accountId: accRevenue.id,
      date: new Date("2026-08-01"),
      type: "CREDIT",
      amount: 124800,
      referenceId: inv1.id,
      description: "Revenue from invoice APX-2026-0001",
    }
  });

  await prisma.ledgerEntry.create({
    data: {
      accountId: accBank.id,
      date: new Date("2026-08-01"),
      type: "CREDIT",
      amount: 45000,
      description: "DLF Office Rent Paid",
    }
  });
  await prisma.ledgerEntry.create({
    data: {
      accountId: accExpense.id,
      date: new Date("2026-08-01"),
      type: "DEBIT",
      amount: 45000,
      description: "DLF Office Rent Expense",
    }
  });

  console.log("Accounting General Ledger entries configured.");

  // 18. Tasks (Work management)
  await prisma.task.create({
    data: {
      title: "Deliver ThinkPad Laptop orders to DLF customer",
      description: "Coordinate with logistics team, generate delivery challan and send package.",
      assignedEmployeeId: employees[4].id, // Deepak Yadav
      priority: "HIGH",
      startDate: new Date(),
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      status: "IN_PROGRESS",
    }
  });

  await prisma.task.create({
    data: {
      title: "Complete audit of Q1 taxes & GST filings",
      description: "Prepare summaries of all tax outputs from sales and tax inputs from purchases.",
      assignedEmployeeId: employees[1].id, // Ananya Sen
      priority: "URGENT",
      startDate: new Date(),
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      status: "PENDING",
    }
  });

  await prisma.task.create({
    data: {
      title: "Design brochure mockups for new software suite",
      description: "Draft graphical layout of product listings.",
      assignedEmployeeId: employees[5].id, // Neeta Luthra
      priority: "LOW",
      startDate: new Date(),
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: "COMPLETED",
    }
  });

  console.log("Work tasks logged.");

  // 19. Notifications (Low Stock, Overdue elements)
  await prisma.notification.create({
    data: {
      message: "Low stock alert: Product 'Logitech MX Keys Keyboard' (ELC-KEY-03) has 3 units remaining.",
      type: "LOW_STOCK",
      read: false,
    }
  });

  await prisma.notification.create({
    data: {
      message: "Low stock alert: Product 'Logitech MX Master 3S Mouse' (ELC-MOU-04) has 2 units remaining.",
      type: "LOW_STOCK",
      read: false,
    }
  });

  await prisma.notification.create({
    data: {
      message: "Out of stock alert: Product 'TP-Link AX3000 Wi-Fi 6 Router' (ELC-ROU-08) is out of stock.",
      type: "LOW_STOCK",
      read: false,
    }
  });

  await prisma.notification.create({
    data: {
      message: "Invoice APX-2026-0003 for Adani Power is overdue by 10 days.",
      type: "INVOICE_OVERDUE",
      read: false,
    }
  });

  await prisma.notification.create({
    data: {
      message: "Leave Request: Kunal Mehra requested 3 days Casual Leave.",
      type: "LEAVE_REQUEST",
      read: false,
    }
  });

  console.log("Notifications triggered.");

  // 20. Audit Logs
  await prisma.auditLog.create({
    data: {
      userId: superAdmin.id,
      userName: superAdmin.name,
      action: "Admin created Invoice APX-2026-0001",
      module: "BILLING",
      recordId: inv1.id,
    }
  });

  await prisma.auditLog.create({
    data: {
      userId: superAdmin.id,
      userName: superAdmin.name,
      action: "Admin updated Employee EMP-003",
      module: "EMPLOYEES",
      recordId: employees[2].id,
    }
  });

  await prisma.auditLog.create({
    data: {
      userId: accountant.id,
      userName: accountant.name,
      action: "Accountant recorded payment for Invoice APX-2026-0002",
      module: "FINANCE",
      recordId: inv2.id,
    }
  });

  console.log("Audit log records updated.");
  console.log("Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding database: ", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
