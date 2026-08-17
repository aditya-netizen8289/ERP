import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import { loginSession, logoutSession, getSessionUser } from "@/lib/auth";

export async function GET(
  request: Request,
  props: { params: Promise<{ action: string }> }
) {
  const { action } = await props.params;

  if (action === "me") {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    try {
      const dbUser = await prisma.user.findUnique({
        where: { email: session.email },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      if (!dbUser || dbUser.status !== "ACTIVE") {
        await logoutSession();
        return NextResponse.json({ authenticated: false }, { status: 401 });
      }

      // Check if employee record exists for extra details
      let employeeDetails = null;
      if (dbUser.role === "EMPLOYEE") {
        employeeDetails = await prisma.employee.findUnique({
          where: { email: dbUser.email },
          include: { branch: true },
        });
      }

      return NextResponse.json({
        authenticated: true,
        user: dbUser,
        employee: employeeDetails,
      });
    } catch (e) {
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST(
  request: Request,
  props: { params: Promise<{ action: string }> }
) {
  const { action } = await props.params;

  // LOGIN
  if (action === "login") {
    try {
      const { email, password } = await request.json();

      if (!email || !password) {
        return NextResponse.json(
          { error: "Email and password are required" },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        return NextResponse.json(
          { error: "Invalid email or password" },
          { status: 401 }
        );
      }

      if (user.status !== "ACTIVE") {
        return NextResponse.json(
          { error: "Account is deactivated. Contact Admin." },
          { status: 403 }
        );
      }

      const passwordMatch = bcrypt.compareSync(password, user.password);
      if (!passwordMatch) {
        return NextResponse.json(
          { error: "Invalid email or password" },
          { status: 401 }
        );
      }

      const sessionUser = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
      };

      await loginSession(sessionUser);

      // Create Audit Log
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          userName: user.name,
          action: `User logged in`,
          module: "AUTH",
        },
      });

      return NextResponse.json({ success: true, user: sessionUser });
    } catch (error) {
      return NextResponse.json(
        { error: "Authentication failed" },
        { status: 500 }
      );
    }
  }

  // LOGOUT
  if (action === "logout") {
    const session = await getSessionUser();
    if (session) {
      await prisma.auditLog.create({
        data: {
          userId: session.id,
          userName: session.name,
          action: `User logged out`,
          module: "AUTH",
        },
      });
    }
    await logoutSession();
    return NextResponse.json({ success: true });
  }

  // CHANGE PASSWORD
  if (action === "change-password") {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
      const { currentPassword, newPassword } = await request.json();

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { error: "All fields are required" },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: session.id },
      });

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const isMatch = bcrypt.compareSync(currentPassword, user.password);
      if (!isMatch) {
        return NextResponse.json(
          { error: "Incorrect current password" },
          { status: 400 }
        );
      }

      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(newPassword, salt);

      await prisma.user.update({
        where: { id: session.id },
        data: { password: hashedPassword },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          userName: session.name,
          action: `User changed password`,
          module: "AUTH",
        },
      });

      return NextResponse.json({ success: true });
    } catch (error) {
      return NextResponse.json(
        { error: "Failed to update password" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
