import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apex ERP - Business & Office Management Software",
  description: "All-in-one ERP software for sales billing, CRM, inventory, HR payroll, expenses, and ledger accounts.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
