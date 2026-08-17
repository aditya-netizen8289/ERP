import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { getSessionUser } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionUser();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Collapsible Sidebar */}
      <Sidebar
        userRole={session.role}
        userName={session.name}
        userEmail={session.email}
      />

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col pl-20 md:pl-64 transition-all duration-300">
        {/* Top Navbar */}
        <Navbar />

        {/* Inner Content Block */}
        <main className="flex-1 p-4 md:p-6 mt-16 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
