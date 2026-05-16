import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Country, State, City } from "country-state-city";
import {
  Leaf,
  CloudSun,
  Store,
  Search,
  MapPin,
  Phone,
  User,
  Wheat,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  MessageSquare,
  Trash2
} from "lucide-react";

const API_BASE = "http://localhost:5100";

const cropOptions = [
  "Wheat / गेहूं",
  "Gram / चना",
  "Maize / मक्का",
  "Rice / धान",
  "Sugarcane / गन्ना",
  "Mustard / सरसों",
  "Potato / आलू",
  "Tomato / टमाटर",
  "Onion / प्याज",
  "Soybean / सोयाबीन",
  "Pea / मटर",
  "Lentil / मसूर",
  "Cotton / कपास",
  "Groundnut / मूंगफली",
  "Barley / जौ",
  "Millet / बाजरा",
  "Sorghum / ज्वार",
  "Chilli / मिर्च",
  "Cabbage / पत्ता गोभी",
  "Cauliflower / फूल गोभी",
  "Brinjal / बैंगन",
  "Okra / भिंडी",
  "Garlic / लहसुन",
  "Coriander / धनिया",
  "Mango / आम",
  "Banana / केला",
  "Apple / सेब",
  "Other / अन्य"
];

const farmingStageOptions = [
  "Sowing / बुवाई",
  "Germination / अंकुरण",
  "Growing / बढ़वार",
  "Flowering / फूल आना",
  "Fruiting / फल लगना",
  "Ripening / पकना",
  "Harvesting / कटाई",
  "Storage / भंडारण"
];

const languageOptions = [
  "Simple Hindi / Hinglish",
  "Hindi / हिंदी",
  "English",
  "Local farmer-friendly language"
];

const initialAdviceForm = {
  cropName: "",
  countryCode: "",
  country: "",
  stateCode: "",
  state: "",
  district: "",
  cityVillage: "",
  farmingStage: "",
  language: "Simple Hindi / Hinglish",
  problemDescription: ""
};

const initialListingForm = {
  farmerName: "",
  contact: "",
  countryCode: "",
  country: "",
  stateCode: "",
  state: "",
  district: "",
  cityVillage: "",
  cropName: "",
  quantity: "",
  expectedPrice: "",
  availableFrom: "",
  notes: ""
};

const initialSearch = {
  countryCode: "",
  country: "",
  stateCode: "",
  state: "",
  district: "",
  cityVillage: "",
  cropName: ""
};

const initialFeedForm = {
  postType: "Farmer Selling",
  name: "",
  contact: "",
  countryCode: "",
  country: "",
  stateCode: "",
  state: "",
  district: "",
  cityVillage: "",
  cropName: "",
  quantity: "",
  price: "",
  message: ""
};

const initialFeedSearch = {
  postType: "",
  countryCode: "",
  country: "",
  stateCode: "",
  state: "",
  district: "",
  cityVillage: "",
  cropName: ""
};

function riskBadgeClass(risk) {
  if (risk === "High") return "badge-soft-red";
  if (risk === "Medium") return "badge-soft-yellow";
  return "badge-soft-green";
}

function sortByName(items) {
  return [...items].sort((a, b) => a.name.localeCompare(b.name));
}

function getAllCountries() {
  return sortByName(Country.getAllCountries());
}

function getStatesByCountry(countryCode) {
  if (!countryCode) return [];
  return sortByName(State.getStatesOfCountry(countryCode));
}

function getCitiesByState(countryCode, stateCode) {
  if (!countryCode || !stateCode) return [];
  return sortByName(City.getCitiesOfState(countryCode, stateCode));
}

function getDistrictsByState(countryCode, stateCode) {
  if (!countryCode || !stateCode) return [];
  const cities = getCitiesByState(countryCode, stateCode);
  const uniqueAreas = [...new Set(cities.map((city) => city.name))];
  return uniqueAreas.sort((a, b) => a.localeCompare(b));
}

export default function App() {
  const [activeTab, setActiveTab] = useState("crop-help");

  const [adviceForm, setAdviceForm] = useState(initialAdviceForm);
  const [adviceResult, setAdviceResult] = useState(null);
  const [adviceLoading, setAdviceLoading] = useState(false);

  const [listingForm, setListingForm] = useState(initialListingForm);
  const [listingLoading, setListingLoading] = useState(false);
  const [listingMessage, setListingMessage] = useState("");

  const [searchForm, setSearchForm] = useState(initialSearch);
  const [listings, setListings] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [feedForm, setFeedForm] = useState(initialFeedForm);
  const [feedSearch, setFeedSearch] = useState(initialFeedSearch);
  const [feeds, setFeeds] = useState([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedMessage, setFeedMessage] = useState("");
  const [feedSearchLoading, setFeedSearchLoading] = useState(false);

  async function getCropAdvice() {
    setAdviceLoading(true);
    setAdviceResult(null);

    const advicePayload = {
      ...adviceForm,
      location: [
        adviceForm.country,
        adviceForm.state,
        adviceForm.district,
        adviceForm.cityVillage
      ]
        .filter(Boolean)
        .join(", ")
    };

    try {
      const res = await axios.post(`${API_BASE}/api/crop-advice`, advicePayload);
      setAdviceResult(res.data);
    } catch {
      setAdviceResult({
        summary: "Backend connection failed.",
        possibleCauses: ["Please check if backend is running on port 5100."],
        riskLevel: "High",
        safeSteps: ["Run backend with npm run dev."],
        whatToAvoid: ["Do not close backend terminal while testing."],
        expertWarning: "Try again after backend is running.",
        farmerFriendlyAnswer:
          "Backend se connection nahi ho paya. Kripya backend server start karke dobara try karein."
      });
    } finally {
      setAdviceLoading(false);
    }
  }
  
  async function addListing() {
  setListingLoading(true);
  setListingMessage("");

  try {
    const res = await axios.post(`${API_BASE}/api/listings`, listingForm);

    setListingMessage(
      res.data.message ||
        "Crop listing added successfully. It will also appear in Farmer-Buyer Feed."
    );

    setListingForm(initialListingForm);
    await searchListings();
    await searchFeeds();
  } catch (error) {
    setListingMessage(
      error.response?.data?.error ||
        "Listing could not be added. Please check required fields."
    );
  } finally {
    setListingLoading(false);
  }
}

  async function searchListings() {
    setSearchLoading(true);

    try {
      const params = {};

      Object.entries(searchForm).forEach(([key, value]) => {
        if (String(value || "").trim()) params[key] = String(value).trim();
      });

      const res = await axios.get(`${API_BASE}/api/listings`, { params });
      setListings(res.data.listings || []);
    } catch {
      setListings([]);
    } finally {
      setSearchLoading(false);
    }
  }

  async function addFeed() {
    setFeedLoading(true);
    setFeedMessage("");

    try {
      const res = await axios.post(`${API_BASE}/api/feeds`, feedForm);
      setFeedMessage(res.data.message || "Feed post added successfully.");
      setFeedForm(initialFeedForm);
      await searchFeeds();
    } catch (error) {
      setFeedMessage(
        error.response?.data?.error ||
          "Feed post add nahi ho payi. Required fields check karein."
      );
    } finally {
      setFeedLoading(false);
    }
  }

  async function searchFeeds() {
    setFeedSearchLoading(true);

    try {
      const params = {};

      Object.entries(feedSearch).forEach(([key, value]) => {
        if (String(value || "").trim()) {
          params[key] = String(value).trim();
        }
      });

      const feedRes = await axios.get(`${API_BASE}/api/feeds`, { params });

      const listingRes = await axios.get(`${API_BASE}/api/listings`, {
        params: {
          country: params.country,
          state: params.state,
          district: params.district,
          cityVillage: params.cityVillage,
          cropName: params.cropName
        }
      });

      const feedPosts = (feedRes.data.feeds || []).map((item) => ({
        ...item,
        source: "feed"
      }));

      const listingFeedPosts = (listingRes.data.listings || []).map((item) => ({
        id: `listing-${item.id}`,
        source: "listing",
        postType: "Farmer Selling",
        name: item.farmerName,
        contact: item.contact,
        country: item.country,
        state: item.state,
        district: item.district,
        cityVillage: item.cityVillage,
        cropName: item.cropName,
        quantity: item.quantity,
        price: item.expectedPrice,
        message:
          item.notes ||
          `${item.cropName} available. Quantity: ${
            item.quantity || "not specified"
          }. Price: ${item.expectedPrice || "contact farmer"}.`,
        createdAt: item.createdAt || new Date().toISOString()
      }));

      const combinedFeeds = [...feedPosts, ...listingFeedPosts];

      const uniqueFeeds = combinedFeeds.filter(
        (item, index, arr) => index === arr.findIndex((x) => x.id === item.id)
      );

      uniqueFeeds.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );

      setFeeds(uniqueFeeds);
    } catch (error) {
      console.error("Search feeds error:", error.response?.data || error.message);
      setFeeds([]);
    } finally {
      setFeedSearchLoading(false);
    }
  }

  async function deletePost(item) {
    const confirmDelete = window.confirm("Do you want to delete this post?");

    if (!confirmDelete) return;

    try {
      const itemId = String(item.id || "");

      if (!itemId) {
        alert("Unable to delete this post because post ID is missing.");
        return;
      }

      if (item.source === "listing" || itemId.startsWith("listing-")) {
        const listingId = itemId.replace("listing-", "");

        if (!listingId) {
          alert("Unable to delete this crop listing because listing ID is missing.");
          return;
        }

        await axios.delete(`${API_BASE}/api/listings/${listingId}`);
      } else {
        await axios.delete(`${API_BASE}/api/feeds/${itemId}`);
      }

      alert("Post deleted successfully.");

      await searchListings();
      await searchFeeds();
    } catch (error) {
      console.error("Delete error:", error.response?.data || error.message);

      alert(
        error.response?.data?.error ||
          "Unable to delete this post. Please check backend server."
      );
    }
  }

  useEffect(() => {
    searchListings();
    searchFeeds();
  }, []);

  return (
    <div className="app-shell">
      <nav className="ks-navbar sticky-top">
        <div className="container-fluid px-4 py-3">
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-3">
              

              <div
                  className="brand-logo-wrap"
                  style={{
                    width: "58px",
                    height: "58px",
                    minWidth: "58px",
                    maxWidth: "58px",
                    minHeight: "58px",
                    maxHeight: "58px",
                    borderRadius: "16px",
                    overflow: "hidden",
                    background: "#ffffff",
                    border: "1px solid rgba(22, 163, 74, 0.25)",
                    boxShadow: "0 10px 24px rgba(22, 163, 74, 0.18)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0
                  }}
                >
                  <img
                    src="/logo.png"
                    alt="KisanSetu_AI Logo"
                    className="brand-logo"
                    style={{
                      width: "58px",
                      height: "58px",
                      maxWidth: "58px",
                      maxHeight: "58px",
                      objectFit: "contain",
                      display: "block"
                    }}
                  />
                </div>

              <div>
                <h3 className="mb-0 fw-black section-title">KisanSetu_AI</h3>
                <div className="muted-text small">
                  Gemma 4 Powered Smart Farming & Direct Farmer Market Connect
                </div>
              </div>
            </div>

            <span className="badge rounded-pill badge-soft-green px-3 py-2">
              AI support for every farmer
            </span>
          </div>
        </div>
      </nav>

      <main className="container-fluid px-4 py-4">
        <section className="hero-card p-4 p-lg-5 mb-4">
          <div className="row g-4 align-items-center">
            <div className="col-lg-7">
              <div className="d-flex align-items-center gap-2 mb-3">
                <Leaf className="text-success" />
                <span className="fw-bold text-success">
                  Global Resilience Track
                </span>
              </div>

              <h1 className="display-5 fw-bold section-title">KisanSetu_AI</h1>

              <p className="lead muted-text mb-4">
                Farmers can get crop problem guidance, safe farming steps, and
                directly list their produce so buyers can connect without
                unnecessary middlemen.
              </p>

              <div className="d-flex flex-wrap gap-2">
                <button
                  className="btn btn-kisan"
                  onClick={() => setActiveTab("crop-help")}
                >
                  <Leaf size={18} className="me-2" />
                  AI Crop Help
                </button>

                <button
                  className="btn btn-outline-success btn-soft"
                  onClick={() => setActiveTab("sell-crop")}
                >
                  <Store size={18} className="me-2" />
                  Sell My Crop
                </button>

                <button
                  className="btn btn-outline-success btn-soft"
                  onClick={() => setActiveTab("find-crop")}
                >
                  <Search size={18} className="me-2" />
                  Find Local Crops
                </button>

                <button
                  className="btn btn-outline-success btn-soft"
                  onClick={() => setActiveTab("feeds")}
                >
                  <MessageSquare size={18} className="me-2" />
                  Farmer-Buyer Feed
                </button>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="soft-card p-4 h-100">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <MessageSquare className="text-success" />
                  <h5 className="fw-bold section-title mb-0">
                    Live Farmer-Buyer Feed
                  </h5>
                </div>

                <p className="muted-text mb-4">
                  Latest farmer supply aur buyer requirement yahan live show hoti hai.
                </p>

                <div className="d-grid gap-3">
                  {feeds.length === 0 ? (
                    <div className="border rounded-4 p-3 bg-light">
                      <span className="badge badge-soft-green rounded-pill mb-2">
                        Feed Ready
                      </span>
                      <h6 className="fw-bold mb-1">No live feed yet</h6>
                      <p className="small muted-text mb-0">
                        Farmer selling post ya buyer requirement add karte hi
                        yahan live feed show hogi.
                      </p>
                    </div>
                  ) : (
                    feeds.slice(0, 2).map((item) => (
                      <div className="border rounded-4 p-3 bg-light" key={item.id}>
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                          <span
                            className={`badge rounded-pill ${
                              item.postType === "Buyer Requirement"
                                ? "badge-soft-yellow"
                                : "badge-soft-green"
                            }`}
                          >
                            {item.postType}
                          </span>

                          <span className="small text-success fw-bold">
                            {item.postType === "Buyer Requirement"
                              ? "Buyer Need"
                              : "Farmer Supply"}
                          </span>
                        </div>

                        <h6 className="fw-bold mb-1">{item.cropName}</h6>

                        <p className="small muted-text mb-2">
                          {item.postType === "Buyer Requirement"
                            ? "Buyer"
                            : "Farmer"}
                          : {item.name} • {item.quantity || "Quantity not specified"} •{" "}
                          {item.price || "Contact directly"}
                        </p>

                        <div className="small text-success fw-bold">
                          {[item.cityVillage, item.district, item.state]
                            .filter(Boolean)
                            .join(", ")}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <button
                  className="btn btn-kisan w-100 mt-4"
                  onClick={() => setActiveTab("feeds")}
                >
                  <MessageSquare size={18} className="me-2" />
                  Open Farmer-Buyer Feed
                </button>
              </div>
            </div>
          </div>

          <div className="row g-3 mt-4">
            <div className="col-md-3">
              <MiniFeatureCard
                icon={<Leaf size={20} />}
                title="AI Crop Help"
                text="Crop problem ka simple AI guidance"
              />
            </div>

            <div className="col-md-3">
              <MiniFeatureCard
                icon={<ShieldCheck size={20} />}
                title="Safe Farming"
                text="Pesticide/fertilizer me safety warning"
              />
            </div>

            <div className="col-md-3">
              <MiniFeatureCard
                icon={<Store size={20} />}
                title="Sell My Crop"
                text="Farmer apni crop direct list kare"
              />
            </div>

            <div className="col-md-3">
              <MiniFeatureCard
                icon={<MessageSquare size={20} />}
                title="Feed Connect"
                text="Buyer need aur farmer supply feed"
              />
            </div>
          </div>
        </section>

        <ul className="nav nav-pills gap-2 mb-4">
          <li className="nav-item">
            <button
              className={`nav-link kisan-tab ${
                activeTab === "crop-help" ? "active bg-success" : "text-success"
              }`}
              onClick={() => setActiveTab("crop-help")}
            >
              <Leaf size={16} className="me-2" />
              AI Crop Help
            </button>
          </li>

          <li className="nav-item">
            <button
              className={`nav-link kisan-tab ${
                activeTab === "sell-crop" ? "active bg-success" : "text-success"
              }`}
              onClick={() => setActiveTab("sell-crop")}
            >
              <Store size={16} className="me-2" />
              Sell My Crop
            </button>
          </li>

          <li className="nav-item">
            <button
              className={`nav-link kisan-tab ${
                activeTab === "find-crop" ? "active bg-success" : "text-success"
              }`}
              onClick={() => setActiveTab("find-crop")}
            >
              <Search size={16} className="me-2" />
              Find Local Crops
            </button>
          </li>

          <li className="nav-item">
            <button
              className={`nav-link kisan-tab ${
                activeTab === "feeds" ? "active bg-success" : "text-success"
              }`}
              onClick={() => setActiveTab("feeds")}
            >
              <MessageSquare size={16} className="me-2" />
              Farmer-Buyer Feed
            </button>
          </li>
        </ul>

        {activeTab === "crop-help" && (
          <CropHelpSection
            form={adviceForm}
            setForm={setAdviceForm}
            loading={adviceLoading}
            result={adviceResult}
            onAnalyze={getCropAdvice}
          />
        )}

        {activeTab === "sell-crop" && (
          <SellCropSection
            form={listingForm}
            setForm={setListingForm}
            loading={listingLoading}
            message={listingMessage}
            onSubmit={addListing}
          />
        )}

        {activeTab === "find-crop" && (
          <FindCropSection
            form={searchForm}
            setForm={setSearchForm}
            listings={listings}
            loading={searchLoading}
            onSearch={searchListings}
            onDelete={deletePost}
          />
        )}

        {activeTab === "feeds" && (
          <FeedSection
            form={feedForm}
            setForm={setFeedForm}
            searchForm={feedSearch}
            setSearchForm={setFeedSearch}
            feeds={feeds}
            loading={feedLoading}
            searchLoading={feedSearchLoading}
            message={feedMessage}
            onSubmit={addFeed}
            onSearch={searchFeeds}
            onDelete={deletePost}
          />
        )}

        <div className="text-center mt-5 footer-note">
          KisanSetu_AI gives supportive guidance only. Final farming treatment,
          chemical dosage, and market decisions should be verified locally.
        </div>
      </main>
    </div>
  );
}

function MiniFeatureCard({ icon, title, text }) {
  return (
    <div className="h-100 rounded-4 border bg-white p-3 shadow-sm">
      <div className="d-flex align-items-center gap-3">
        <div className="text-success">{icon}</div>
        <div>
          <div className="fw-bold section-title">{title}</div>
          <div className="small muted-text">{text}</div>
        </div>
      </div>
    </div>
  );
}

function CropHelpSection({ form, setForm, loading, result, onAnalyze }) {
  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="row g-4">
      <div className="col-lg-6">
        <div className="soft-card p-4">
          <div className="d-flex align-items-center gap-2 mb-3">
            <Leaf className="text-success" />
            <h4 className="mb-0 section-title">AI Crop Help</h4>
          </div>

          <div className="row g-3">
            <CropSelect
              value={form.cropName}
              onChange={(value) => update("cropName", value)}
              required={false}
            />

            <SelectField
              label="Farming Stage / खेती की अवस्था"
              value={form.farmingStage}
              onChange={(value) => update("farmingStage", value)}
              placeholder="Select Stage / अवस्था चुनें"
              options={farmingStageOptions}
            />

            <LocationSelector form={form} setForm={setForm} />

            <SelectField
              label="Language / भाषा"
              value={form.language}
              onChange={(value) => update("language", value)}
              options={languageOptions}
            />

            <div className="col-12">
              <label className="form-label fw-bold">
                Crop Problem Description / फसल की समस्या
              </label>
              <textarea
                className="form-control"
                rows="7"
                value={form.problemDescription}
                onChange={(e) => update("problemDescription", e.target.value)}
                placeholder="Write crop problem here"
              />
            </div>
          </div>

          <button
            className="btn btn-kisan mt-4"
            onClick={onAnalyze}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="me-2" />
                Analyzing...
              </>
            ) : (
              <>
                <CloudSun size={18} className="me-2" />
                Get Farming Advice
              </>
            )}
          </button>
        </div>
      </div>

      <div className="col-lg-6">
        <CropResult result={result} />
      </div>
    </div>
  );
}

function CropResult({ result }) {
  if (!result) {
    return (
      <div className="result-card p-4 h-100">
        <div className="brand-icon mb-3">
          <Wheat size={28} />
        </div>

        <h4 className="section-title">Advice will appear here</h4>

        <p className="muted-text">
          Farmer problem enter karo aur AI crop guidance generate karo.
        </p>

        <div className="d-grid gap-2 mt-4">
          {[
            "Possible crop cause",
            "Safe next steps",
            "What to avoid",
            "Expert warning",
            "Farmer-friendly Hindi answer"
          ].map((item) => (
            <div key={item} className="border rounded-3 p-3 bg-light">
              <CheckIcon /> {item}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="result-card p-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h4 className="section-title mb-0">AI Farming Advice</h4>
        <span className={`badge ${riskBadgeClass(result.riskLevel)} px-3 py-2`}>
          {result.riskLevel || "Medium"}
        </span>
      </div>

      <p className="muted-text">{result.summary}</p>

      <ResultBlock title="Possible Causes" items={result.possibleCauses} />
      <ResultBlock title="Safe Steps" items={result.safeSteps} />
      <ResultBlock title="What To Avoid" items={result.whatToAvoid} />

      <div className="alert alert-warning rounded-4 mt-3">
        <AlertTriangle size={18} className="me-2" />
        <strong>Expert Warning:</strong> {result.expertWarning}
      </div>

      <div className="border rounded-4 p-3 bg-light mt-3">
        <h6 className="fw-bold section-title">Farmer Friendly Answer</h6>
        <p className="mb-0">{result.farmerFriendlyAnswer}</p>
      </div>
    </div>
  );
}

function ResultBlock({ title, items }) {
  return (
    <div className="mt-3">
      <h6 className="fw-bold">{title}</h6>
      <ul className="mb-0">
        {(items || []).map((item, index) => (
          <li key={index} className="mb-1">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SellCropSection({ form, setForm, loading, message, onSubmit }) {
  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="soft-card p-4">
      <div className="d-flex align-items-center gap-2 mb-3">
        <Store className="text-success" />
        <h4 className="mb-0 section-title">Sell My Crop</h4>
      </div>

      <p className="muted-text">
        Farmer apni crop, quantity, location aur contact details add karega.
        Buyer directly farmer se connect kar sakta hai.
      </p>

      {message && (
        <div className="alert alert-info rounded-4 fw-bold">{message}</div>
      )}

      <div className="row g-3">
        <Input
          label="Farmer Name / किसान का नाम *"
          value={form.farmerName}
          onChange={(value) => update("farmerName", value)}
          placeholder="Enter farmer name"
        />

        <Input
          label="Mobile / Contact *"
          value={form.contact}
          onChange={(value) => update("contact", value)}
          placeholder="Enter mobile/contact number"
        />

        <LocationSelector form={form} setForm={setForm} />

        <CropSelect
          value={form.cropName}
          onChange={(value) => update("cropName", value)}
          required
        />

        <Input
          label="Quantity / मात्रा"
          value={form.quantity}
          onChange={(value) => update("quantity", value)}
          placeholder="Enter crop quantity"
        />

        <Input
          label="Expected Price / अपेक्षित कीमत"
          value={form.expectedPrice}
          onChange={(value) => update("expectedPrice", value)}
          placeholder="Enter expected price"
        />

        <Input
          label="Available From / उपलब्ध तारीख"
          value={form.availableFrom}
          onChange={(value) => update("availableFrom", value)}
          placeholder="Enter availability date"
        />

        <div className="col-12">
          <label className="form-label fw-bold">
            Extra Notes / अतिरिक्त जानकारी
          </label>
          <textarea
            className="form-control"
            rows="4"
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Write extra crop details"
          />
        </div>
      </div>

      <button
        className="btn btn-kisan mt-4"
        onClick={onSubmit}
        disabled={loading}
      >
        {loading ? "Saving..." : "Add Crop Listing"}
      </button>
    </div>
  );
}

function FindCropSection({
  form,
  setForm,
  listings,
  loading,
  onSearch,
  onDelete
}) {
  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="row g-4">
      <div className="col-lg-4">
        <div className="soft-card p-4">
          <div className="d-flex align-items-center gap-2 mb-3">
            <Search className="text-success" />
            <h4 className="mb-0 section-title">Find Local Crops</h4>
          </div>

          <LocationSelector form={form} setForm={setForm} />

          <CropSelect
            value={form.cropName}
            onChange={(value) => update("cropName", value)}
            required={false}
          />

          <button className="btn btn-kisan w-100 mt-3" onClick={onSearch}>
            {loading ? "Searching..." : "Search Farmers"}
          </button>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="soft-card p-4">
          <h4 className="section-title">Available Crop Listings</h4>

          <p className="muted-text">
            Found {listings.length} local crop listing(s).
          </p>

          <div className="row g-3">
            {listings.length === 0 && (
              <div className="col-12">
                <div className="alert alert-light rounded-4">
                  No listings found. Add a crop listing first.
                </div>
              </div>
            )}

            {listings.map((item) => (
              <div className="col-md-6" key={item.id}>
                <div className="listing-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <h5 className="fw-bold section-title mb-1">
                        {item.cropName}
                      </h5>
                      <div className="small muted-text">
                        {item.quantity || "Quantity not specified"}
                      </div>
                    </div>

                    <div className="text-end">
                      <span className="badge badge-soft-green rounded-pill d-block mb-2">
                        Direct Farmer
                      </span>

                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={() =>
                          onDelete({
                            ...item,
                            id: `listing-${item.id}`,
                            source: "listing"
                          })
                        }
                      >
                        <Trash2 size={14} className="me-1" />
                        Delete
                      </button>
                    </div>
                  </div>

                  <hr />

                  <div className="d-grid gap-2 small">
                    <div>
                      <User size={15} className="me-2 text-success" />
                      {item.farmerName}
                    </div>

                    <div>
                      <Phone size={15} className="me-2 text-success" />
                      {item.contact}
                    </div>

                    <div>
                      <MapPin size={15} className="me-2 text-success" />
                      {[item.cityVillage, item.district, item.state, item.country]
                        .filter(Boolean)
                        .join(", ")}
                    </div>

                    <div>
                      <Wheat size={15} className="me-2 text-success" />
                      Price: {item.expectedPrice || "Contact farmer"}
                    </div>
                  </div>

                  {item.notes && (
                    <div className="mt-3 small bg-light rounded-3 p-2">
                      {item.notes}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FeedSection({
  form,
  setForm,
  searchForm,
  setSearchForm,
  feeds,
  loading,
  searchLoading,
  message,
  onSubmit,
  onSearch,
  onDelete
}) {
  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateSearch(key, value) {
    setSearchForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="row g-4">
      <div className="col-lg-5">
        <div className="soft-card p-4">
          <div className="d-flex align-items-center gap-2 mb-3">
            <MessageSquare className="text-success" />
            <h4 className="mb-0 section-title">Farmer-Buyer Feed</h4>
          </div>

          <p className="muted-text">
            Farmer apni available crop post karega. Buyer apni requirement post
            karega. Dono direct ek dusre se connect kar sakte hain.
          </p>

          {message && (
            <div className="alert alert-info rounded-4 fw-bold">{message}</div>
          )}

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-bold">Post Type *</label>
              <select
                className="form-select"
                value={form.postType}
                onChange={(e) => update("postType", e.target.value)}
              >
                <option>Farmer Selling</option>
                <option>Buyer Requirement</option>
              </select>
            </div>

            <Input
              label={
                form.postType === "Buyer Requirement"
                  ? "Buyer Name / खरीदार का नाम *"
                  : "Farmer Name / किसान का नाम *"
              }
              value={form.name}
              onChange={(value) => update("name", value)}
              placeholder={
                form.postType === "Buyer Requirement"
                  ? "Enter buyer name"
                  : "Enter farmer name"
              }
            />

            <Input
              label="Mobile / Contact *"
              value={form.contact}
              onChange={(value) => update("contact", value)}
              placeholder="Enter mobile/contact number"
            />

            <LocationSelector form={form} setForm={setForm} />

            <CropSelect
              value={form.cropName}
              onChange={(value) => update("cropName", value)}
              required
            />

            <Input
              label="Quantity / मात्रा"
              value={form.quantity}
              onChange={(value) => update("quantity", value)}
              placeholder={
                form.postType === "Buyer Requirement"
                  ? "Enter required quantity"
                  : "Enter available quantity"
              }
            />

            <Input
              label={
                form.postType === "Buyer Requirement"
                  ? "Budget / खरीद बजट"
                  : "Price / बिक्री कीमत"
              }
              value={form.price}
              onChange={(value) => update("price", value)}
              placeholder={
                form.postType === "Buyer Requirement"
                  ? "Enter buying budget"
                  : "Enter selling price"
              }
            />

            <div className="col-12">
              <label className="form-label fw-bold">
                Feed Message / पोस्ट मैसेज *
              </label>
              <textarea
                className="form-control"
                rows="4"
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
                placeholder={
                  form.postType === "Buyer Requirement"
                    ? "Write what crop you need"
                    : "Write what crop you have available"
                }
              />
            </div>
          </div>

          <button
            className="btn btn-kisan mt-4"
            onClick={onSubmit}
            disabled={loading}
          >
            {loading ? "Posting..." : "Post Feed"}
          </button>
        </div>
      </div>

      <div className="col-lg-7">
        <div className="soft-card p-4 mb-4">
          <h4 className="section-title">Search Feed</h4>

          <p className="muted-text">
            Buyer ya farmer feed ko location aur crop ke according filter karo.
          </p>

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-bold">Post Type</label>
              <select
                className="form-select"
                value={searchForm.postType}
                onChange={(e) => updateSearch("postType", e.target.value)}
              >
                <option value="">All Posts</option>
                <option>Farmer Selling</option>
                <option>Buyer Requirement</option>
              </select>
            </div>

            <LocationSelector form={searchForm} setForm={setSearchForm} />

            <CropSelect
              value={searchForm.cropName}
              onChange={(value) => updateSearch("cropName", value)}
              required={false}
            />
          </div>

          <button className="btn btn-kisan mt-4" onClick={onSearch}>
            {searchLoading ? "Searching..." : "Search Feed"}
          </button>
        </div>

        <div className="soft-card p-4">
          <h4 className="section-title">Latest Feed Posts</h4>

          <p className="muted-text">Found {feeds.length} feed post(s).</p>

          <div className="row g-3">
            {feeds.length === 0 && (
              <div className="col-12">
                <div className="alert alert-light rounded-4">
                  No feed posts found. Add a farmer or buyer feed first.
                </div>
              </div>
            )}

            {feeds.map((item) => (
              <div className="col-12" key={item.id}>
                <div className="listing-card p-3">
                  <div className="d-flex justify-content-between align-items-start gap-3">
                    <div>
                      <span
                        className={`badge rounded-pill ${
                          item.postType === "Buyer Requirement"
                            ? "badge-soft-yellow"
                            : "badge-soft-green"
                        }`}
                      >
                        {item.postType}
                      </span>

                      <h5 className="fw-bold section-title mt-2 mb-1">
                        {item.cropName}
                      </h5>

                      <p className="mb-2">{item.message}</p>
                    </div>

                    <div className="text-end">
                      <div className="small muted-text mb-2">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </div>

                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={() => onDelete(item)}
                        title="Delete this post"
                      >
                        <Trash2 size={14} className="me-1" />
                        Delete
                      </button>
                    </div>
                  </div>

                  <hr />

                  <div className="row small g-2">
                    <div className="col-md-6">
                      <User size={15} className="me-2 text-success" />
                      {item.postType === "Buyer Requirement" ? "Buyer" : "Farmer"}:{" "}
                      {item.name}
                    </div>

                    <div className="col-md-6">
                      <Phone size={15} className="me-2 text-success" />
                      {item.contact}
                    </div>

                    <div className="col-md-6">
                      <MapPin size={15} className="me-2 text-success" />
                      {[item.cityVillage, item.district, item.state, item.country]
                        .filter(Boolean)
                        .join(", ")}
                    </div>

                    <div className="col-md-6">
                      <Wheat size={15} className="me-2 text-success" />
                      Quantity: {item.quantity || "Not specified"}
                    </div>

                    <div className="col-md-6">
                      {item.postType === "Buyer Requirement" ? "Budget" : "Price"}:{" "}
                      {item.price || "Contact directly"}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function LocationSelector({ form, setForm }) {
  const countries = useMemo(() => getAllCountries(), []);

  const states = useMemo(
    () => getStatesByCountry(form.countryCode),
    [form.countryCode]
  );

  const districts = useMemo(
    () => getDistrictsByState(form.countryCode, form.stateCode),
    [form.countryCode, form.stateCode]
  );

  const cities = useMemo(
    () => getCitiesByState(form.countryCode, form.stateCode),
    [form.countryCode, form.stateCode]
  );

  function updateCountry(countryCode) {
    const selectedCountry = countries.find(
      (item) => item.isoCode === countryCode
    );

    setForm((prev) => ({
      ...prev,
      countryCode,
      country: selectedCountry?.name || "",
      stateCode: "",
      state: "",
      district: "",
      cityVillage: ""
    }));
  }

  function updateState(stateCode) {
    const selectedState = states.find((item) => item.isoCode === stateCode);

    setForm((prev) => ({
      ...prev,
      stateCode,
      state: selectedState?.name || "",
      district: "",
      cityVillage: ""
    }));
  }

  function updateDistrict(districtName) {
    setForm((prev) => ({
      ...prev,
      district: districtName,
      cityVillage: ""
    }));
  }

  function updateCity(cityName) {
    setForm((prev) => ({
      ...prev,
      cityVillage: cityName
    }));
  }

  return (
    <>
      <div className="col-md-6">
        <label className="form-label fw-bold">Country / देश</label>
        <select
          className="form-select"
          value={form.countryCode}
          onChange={(e) => updateCountry(e.target.value)}
        >
          <option value="">Select Country / देश चुनें</option>
          {countries.map((country) => (
            <option key={country.isoCode} value={country.isoCode}>
              {country.name}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-6">
        <label className="form-label fw-bold">State / राज्य</label>
        <select
          className="form-select"
          value={form.stateCode}
          onChange={(e) => updateState(e.target.value)}
          disabled={!form.countryCode}
        >
          <option value="">Select State / राज्य चुनें</option>
          {states.map((state) => (
            <option key={state.isoCode} value={state.isoCode}>
              {state.name}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-6">
        <label className="form-label fw-bold">District / Area / जिला</label>
        <select
          className="form-select"
          value={form.district}
          onChange={(e) => updateDistrict(e.target.value)}
          disabled={!form.stateCode}
        >
          <option value="">Select District/Area / जिला चुनें</option>
          {districts.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-6">
        <label className="form-label fw-bold">City / Village / शहर-गांव</label>
        <select
          className="form-select"
          value={form.cityVillage}
          onChange={(e) => updateCity(e.target.value)}
          disabled={!form.stateCode}
        >
          <option value="">Select City/Village / शहर-गांव चुनें</option>
          {cities.map((city) => (
            <option
              key={`${city.name}-${city.latitude}-${city.longitude}`}
              value={city.name}
            >
              {city.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

function CropSelect({ value, onChange, required = false }) {
  return (
    <div className="col-md-6">
      <label className="form-label fw-bold">
        Crop Name / फसल का नाम {required ? "*" : ""}
      </label>

      <select
        className="form-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select Crop / फसल चुनें</option>
        {cropOptions.map((crop) => (
          <option key={crop} value={crop}>
            {crop}
          </option>
        ))}
      </select>
    </div>
  );
}

function SelectField({ label, value, onChange, options, placeholder = "Select" }) {
  return (
    <div className="col-md-6">
      <label className="form-label fw-bold">{label}</label>

      <select
        className="form-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </div>
  );
}

function Input({ label, value, onChange, placeholder = "" }) {
  return (
    <div className="col-md-6">
      <label className="form-label fw-bold">{label}</label>

      <input
        className="form-control"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function CheckIcon() {
  return <span className="text-success fw-bold me-2">✓</span>;
}