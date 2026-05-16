require("dotenv").config();

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 5100;
const OLLAMA_URL =
  process.env.OLLAMA_URL || "http://localhost:11434/api/generate";
const GEMMA_MODEL = process.env.GEMMA_MODEL || "gemma4:31b-cloud";

const DATA_DIR = path.join(__dirname, "data");
const LISTINGS_FILE = path.join(DATA_DIR, "cropListings.json");
const FEEDS_FILE = path.join(DATA_DIR, "feeds.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(LISTINGS_FILE)) {
    fs.writeFileSync(LISTINGS_FILE, JSON.stringify([], null, 2));
  }

  if (!fs.existsSync(FEEDS_FILE)) {
    fs.writeFileSync(FEEDS_FILE, JSON.stringify([], null, 2));
  }
}

function readJsonArray(filePath) {
  ensureDataFile();

  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
    return [];
  }
}

function writeJsonArray(filePath, data) {
  ensureDataFile();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function readListings() {
  return readJsonArray(LISTINGS_FILE);
}

function writeListings(listings) {
  writeJsonArray(LISTINGS_FILE, listings);
}

function readFeeds() {
  return readJsonArray(FEEDS_FILE);
}

function writeFeeds(feeds) {
  writeJsonArray(FEEDS_FILE, feeds);
}

function safeIncludes(value, query) {
  return String(value || "")
    .toLowerCase()
    .includes(String(query || "").toLowerCase());
}

function buildCropAdvicePrompt(payload) {
  const { cropName, problemDescription, location, language, farmingStage } =
    payload;

  return `
You are KisanSetu_AI, a Gemma 4 powered smart farming assistant.

Goal:
Help farmers understand crop problems, weather/farming risk, and safe next steps in simple language.

Important safety rules:
- Do not give dangerous pesticide dosage as a final authority.
- Suggest consulting local agriculture officer or certified expert for chemical use.
- Give practical, low-risk steps first.
- Use simple farmer-friendly language.
- If uncertainty exists, say "possible problem" not final diagnosis.

Farmer details:
Crop: ${cropName || "Not provided"}
Location: ${location || "Not provided"}
Farming stage: ${farmingStage || "Not provided"}
Preferred language: ${language || "Hindi / Simple Hinglish"}

Farmer problem:
"""
${problemDescription || "No problem description provided"}
"""

Return ONLY valid JSON in this format:

{
  "summary": "short crop problem summary",
  "possibleCauses": ["cause 1", "cause 2"],
  "riskLevel": "Low | Medium | High",
  "safeSteps": ["step 1", "step 2", "step 3"],
  "whatToAvoid": ["avoid 1", "avoid 2"],
  "expertWarning": "short warning to verify with local agriculture expert",
  "farmerFriendlyAnswer": "full answer in simple Hindi/Hinglish"
}
`;
}

function extractJson(rawText) {
  if (!rawText || typeof rawText !== "string") return null;

  const start = rawText.indexOf("{");
  const end = rawText.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) return null;

  const jsonText = rawText.slice(start, end + 1);

  try {
    return JSON.parse(jsonText);
  } catch {
    try {
      const repaired = jsonText
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]");
      return JSON.parse(repaired);
    } catch {
      return null;
    }
  }
}

function fallbackCropAdvice() {
  return {
    summary:
      "KisanSetu_AI ne basic safety analysis diya hai. Gemma model response parse nahi ho paya.",
    possibleCauses: [
      "Paani, mitti, pest ya disease ki wajah se problem ho sakti hai",
      "Exact diagnosis ke liye leaf/crop inspection zaroori hai"
    ],
    riskLevel: "Medium",
    safeSteps: [
      "Crop ki close photo aur field condition note karein",
      "Affected leaf/plant ko healthy plant se compare karein",
      "Local agriculture officer ya expert se verify karein",
      "Chemical pesticide bina expert advice ke high dose me use na karein"
    ],
    whatToAvoid: [
      "Bina diagnosis ke strong pesticide use na karein",
      "Internet advice ko final treatment na maanein"
    ],
    expertWarning:
      "Final treatment ke liye local agriculture expert se salah zaroor lein.",
    farmerFriendlyAnswer:
      "Yeh problem kai wajah se ho sakti hai, jaise pest, disease, paani ki kami, ya nutrient deficiency. Pehle crop ki condition check karein, affected leaf ki photo rakhein, aur local agriculture expert se confirm karke hi pesticide/fertilizer use karein."
  };
}

app.get("/", (req, res) => {
  res.json({
    app: "KisanSetu_AI",
    title:
      "KisanSetu_AI: Gemma 4 Powered Smart Farming & Direct Farmer Market Connect",
    tagline: "AI support for every farmer, in simple language.",
    status: "Backend is running",
    model: GEMMA_MODEL,
    endpoints: {
      health: "/api/health",
      cropAdvice: "/api/crop-advice",
      listings: "/api/listings",
      feeds: "/api/feeds"
    }
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    app: "KisanSetu_AI",
    status: "ok",
    model: GEMMA_MODEL,
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

app.post("/api/crop-advice", async (req, res) => {
  try {
    const payload = req.body || {};

    if (!payload.cropName && !payload.problemDescription) {
      return res.status(400).json({
        error: "Please provide crop name or problem description."
      });
    }

    const prompt = buildCropAdvicePrompt(payload);

    try {
      const response = await axios.post(
        OLLAMA_URL,
        {
          model: GEMMA_MODEL,
          prompt,
          stream: false,
          format: "json",
          options: {
            temperature: 0.2,
            top_p: 0.9
          }
        },
        { timeout: 90000 }
      );

      const rawText = response.data.response || "";
      const parsed = extractJson(rawText);

      if (parsed) {
        return res.json({
          ...parsed,
          engine: "gemma",
          model: GEMMA_MODEL
        });
      }

      return res.json({
        ...fallbackCropAdvice(),
        engine: "fallback",
        model: GEMMA_MODEL
      });
    } catch (modelError) {
      console.log("Gemma/Ollama error:", modelError.message);

      return res.json({
        ...fallbackCropAdvice(),
        engine: "fallback",
        model: GEMMA_MODEL
      });
    }
  } catch (error) {
    console.error("Crop advice error:", error);

    return res.status(500).json({
      error: "Internal server error"
    });
  }
});

app.post("/api/listings", (req, res) => {
  try {
    const {
      farmerName,
      contact,
      country,
      state,
      district,
      cityVillage,
      cropName,
      quantity,
      expectedPrice,
      availableFrom,
      notes
    } = req.body;

    if (!farmerName || !contact || !state || !district || !cropName) {
      return res.status(400).json({
        error:
          "farmerName, contact, state, district, and cropName are required."
      });
    }

    const listings = readListings();

    const newListing = {
      id: Date.now().toString(),
      farmerName: String(farmerName),
      contact: String(contact),
      country: String(country || ""),
      state: String(state || ""),
      district: String(district || ""),
      cityVillage: String(cityVillage || ""),
      cropName: String(cropName),
      quantity: String(quantity || ""),
      expectedPrice: String(expectedPrice || ""),
      availableFrom: String(availableFrom || ""),
      notes: String(notes || ""),
      createdAt: new Date().toISOString()
    };

    listings.unshift(newListing);
    writeListings(listings);

    return res.status(201).json({
      message: "Crop listing added successfully.",
      listing: newListing
    });
  } catch (error) {
    console.error("Add listing error:", error);

    return res.status(500).json({
      error: "Internal server error while adding crop listing."
    });
  }
});

app.get("/api/listings", (req, res) => {
  try {
    const { country, state, district, cityVillage, cropName } = req.query;

    let listings = readListings();

    if (country) listings = listings.filter((item) => safeIncludes(item.country, country));
    if (state) listings = listings.filter((item) => safeIncludes(item.state, state));
    if (district) listings = listings.filter((item) => safeIncludes(item.district, district));
    if (cityVillage) listings = listings.filter((item) => safeIncludes(item.cityVillage, cityVillage));
    if (cropName) listings = listings.filter((item) => safeIncludes(item.cropName, cropName));

    return res.json({
      count: listings.length,
      listings
    });
  } catch (error) {
    console.error("Search listing error:", error);

    return res.status(500).json({
      error: "Internal server error while searching crop listings."
    });
  }
});

app.delete("/api/listings/:id", (req, res) => {
  try {
    const { id } = req.params;

    const listings = readListings();
    const updatedListings = listings.filter(
      (item) => String(item.id) !== String(id)
    );

    if (listings.length === updatedListings.length) {
      return res.status(404).json({
        error: "Crop listing not found."
      });
    }

    writeListings(updatedListings);

    return res.json({
      message: "Crop listing deleted successfully."
    });
  } catch (error) {
    console.error("Delete listing error:", error);

    return res.status(500).json({
      error: "Internal server error while deleting crop listing."
    });
  }
});

app.post("/api/feeds", (req, res) => {
  try {
    const {
      postType,
      name,
      contact,
      country,
      state,
      district,
      cityVillage,
      cropName,
      quantity,
      price,
      message
    } = req.body;

    if (!postType || !name || !contact || !cropName || !message) {
      return res.status(400).json({
        error: "postType, name, contact, cropName, and message are required."
      });
    }

    const feeds = readFeeds();

    const newFeed = {
      id: Date.now().toString(),
      postType: String(postType),
      name: String(name),
      contact: String(contact),
      country: String(country || ""),
      state: String(state || ""),
      district: String(district || ""),
      cityVillage: String(cityVillage || ""),
      cropName: String(cropName),
      quantity: String(quantity || ""),
      price: String(price || ""),
      message: String(message),
      createdAt: new Date().toISOString()
    };

    feeds.unshift(newFeed);
    writeFeeds(feeds);

    return res.status(201).json({
      message: "Feed post added successfully.",
      feed: newFeed
    });
  } catch (error) {
    console.error("Add feed error:", error);

    return res.status(500).json({
      error: "Internal server error while adding feed post."
    });
  }
});

app.get("/api/feeds", (req, res) => {
  try {
    const { postType, country, state, district, cityVillage, cropName } =
      req.query;

    let feeds = readFeeds();

    if (postType) feeds = feeds.filter((item) => safeIncludes(item.postType, postType));
    if (country) feeds = feeds.filter((item) => safeIncludes(item.country, country));
    if (state) feeds = feeds.filter((item) => safeIncludes(item.state, state));
    if (district) feeds = feeds.filter((item) => safeIncludes(item.district, district));
    if (cityVillage) feeds = feeds.filter((item) => safeIncludes(item.cityVillage, cityVillage));
    if (cropName) feeds = feeds.filter((item) => safeIncludes(item.cropName, cropName));

    return res.json({
      count: feeds.length,
      feeds
    });
  } catch (error) {
    console.error("Search feed error:", error);

    return res.status(500).json({
      error: "Internal server error while searching feed posts."
    });
  }
});

app.delete("/api/feeds/:id", (req, res) => {
  try {
    const { id } = req.params;

    const feeds = readFeeds();
    const updatedFeeds = feeds.filter((item) => String(item.id) !== String(id));

    if (feeds.length === updatedFeeds.length) {
      return res.status(404).json({
        error: "Feed post not found."
      });
    }

    writeFeeds(updatedFeeds);

    return res.json({
      message: "Feed post deleted successfully."
    });
  } catch (error) {
    console.error("Delete feed error:", error);

    return res.status(500).json({
      error: "Internal server error while deleting feed post."
    });
  }
});

app.listen(PORT, () => {
  ensureDataFile();
  console.log(`KisanSetu_AI backend running on http://localhost:${PORT}`);
  console.log(`Model: ${GEMMA_MODEL}`);
});