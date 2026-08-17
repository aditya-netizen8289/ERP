import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

// Indian GST State Codes Map
const STATE_CODES: Record<string, string> = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman & Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh"
};

// Seeded corporate profiles for exact matches
const MOCK_GSTIN_REGISTRY: Record<string, any> = {
  "06AAAAA1111A1Z1": {
    companyName: "Tata Steel Projects Ltd",
    name: "Rajesh Sen",
    address: "Plot 14, Sector 32, Gurugram, Haryana - 122001",
    email: "procurement@tatasteel.com",
    phone: "9810123456"
  },
  "27AAACR1234F1Z5": {
    companyName: "Reliance Industries Retail",
    name: "Mukesh K. Mehta",
    address: "Maker Chambers IV, 222 Nariman Point, Mumbai, Maharashtra - 400021",
    email: "retail@reliance.com",
    phone: "9930098765"
  },
  "29AAACI5678B2Z9": {
    companyName: "Infosys Technologies Ltd",
    name: "Sudha Murthy",
    address: "Electronics City, Hosur Road, Bengaluru, Karnataka - 560100",
    email: "accounts@infosys.com",
    phone: "9880011223"
  },
  "07AAAAA2222A2Z2": {
    companyName: "Apex Solutions India",
    name: "Amit Sharma",
    address: "Building B, Connaught Place, New Delhi - 110001",
    email: "billing@apex.com",
    phone: "9811223344"
  },
  "09AGUPS6174P2Z0": {
    companyName: "SHRIVASTAVA AND ASSOCIATES",
    name: "VIKRAM SRIVASTAVA",
    address: "E BLOCK MARKET, SHOP NO 5, E-110A, SECTOR 55, Noida, Gautambuddha Nagar, Uttar Pradesh - 201301",
    email: "contact@shrivastava.com",
    phone: "9876550091"
  }
};

export async function GET(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const gstin = searchParams.get("gstin")?.toUpperCase().trim();

    if (!gstin) {
      return NextResponse.json({ error: "GSTIN parameter is required" }, { status: 400 });
    }

    // Validate GSTIN pattern (15 characters)
    if (gstin.length !== 15) {
      return NextResponse.json({ error: "Invalid GSTIN length. Must be exactly 15 characters." }, { status: 400 });
    }

    const stateCode = gstin.substring(0, 2);
    const stateName = STATE_CODES[stateCode];

    if (!stateName) {
      return NextResponse.json({ error: "Invalid state code prefix in GSTIN" }, { status: 400 });
    }

    // Check if we have a mock registry entry
    if (MOCK_GSTIN_REGISTRY[gstin]) {
      return NextResponse.json({
        success: true,
        gstin,
        state: stateName,
        ...MOCK_GSTIN_REGISTRY[gstin]
      });
    }

    // Generate dynamic realistic corporate details based on PAN characters
    const pan = gstin.substring(2, 12);
    const entityTypeChar = pan.charAt(3); // 4th letter of PAN indicates status (e.g. P = Personal, C = Company, H = HUF, F = Firm)
    
    let suffix = "Enterprises";
    if (entityTypeChar === "C") suffix = "Private Limited";
    else if (entityTypeChar === "F") suffix = "and Partners";
    else if (entityTypeChar === "P") suffix = "Proprietorship";

    // Auto-generate company name using PAN initials
    const prefixWord = pan.substring(0, 4);
    const companyName = `${prefixWord} ${suffix}`;
    
    // Generate address inside the matched state
    const address = `Industrial Area Phase II, Capital District Office, ${stateName} - India`;

    return NextResponse.json({
      success: true,
      gstin,
      state: stateName,
      companyName,
      name: `${prefixWord.charAt(0) + prefixWord.substring(1).toLowerCase()} Kumar`,
      address,
      email: `finance@${prefixWord.toLowerCase()}corp.com`,
      phone: "98765" + Math.floor(10000 + Math.random() * 90000)
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to lookup GSTIN registry" }, { status: 500 });
  }
}
