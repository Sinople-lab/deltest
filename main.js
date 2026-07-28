const ENDPOINT = "https://nyc.cloud.appwrite.io/v1";
const PROJECT_ID = "6a63e18100085b593580";
const DATABASE_ID = "6a63e1ae0013c0f82c8e";
const COLLECTION_ID = "shelly";

const apiKeyEl = null;
const idValueEl = document.getElementById("idValue");
const locationValueEl = document.getElementById("locationValue");
const searchBtn = document.getElementById("searchBtn");
const resetBtn = document.getElementById("resetBtn");
const resultsCard = document.getElementById("resultsCard");
const matchSummary = document.getElementById("matchSummary");
const matchList = document.getElementById("matchList");
const deleteBtn = document.getElementById("deleteBtn");
const cancelBtn = document.getElementById("cancelBtn");
const statusEl = document.getElementById("status");
const logEl = document.getElementById("log");

let matchedDocs = [];

function setStatus(type, message) {
    statusEl.className = "status show " + type;
    statusEl.textContent = message;
}

function clearStatus() {
    statusEl.className = "status";
    statusEl.textContent = "";
}

function log(message) {
    const stamp = new Date().toLocaleTimeString();
    logEl.textContent = `[${stamp}] ${message}\n` + logEl.textContent;
}

function headers(json = true) {
    const h = {
        "X-Appwrite-Project": PROJECT_ID,
    };
    if (json) h["Content-Type"] = "application/json";
    return h;
}

function buildQueries() {
    const queries = [];
    const idVal = idValueEl.value.trim();
    const locVal = locationValueEl.value.trim();
    if (idVal) queries.push(`equal("id","${idVal.replace(/"/g, '\\"')}")`);
    if (locVal) queries.push(`equal("location","${locVal.replace(/"/g, '\\"')}")`);
    return queries;
}

async function fetchDocuments(queries) {
    const url = new URL(`${ENDPOINT}/databases/${DATABASE_ID}/collections/${COLLECTION_ID}/documents`);
    queries.forEach((q) => url.searchParams.append("queries[]", q));
    url.searchParams.append("limit", "5000");

    const res = await fetch(url, { method: "GET", headers: headers() });
    const body = await res.json();
    if (!res.ok) {
        throw new Error(body?.message || `Request failed (${res.status})`);
    }
    return body.documents || [];
}

async function deleteDocument(docId) {
    const url = `${ENDPOINT}/databases/${DATABASE_ID}/collections/${COLLECTION_ID}/documents/${encodeURIComponent(docId)}`;
    const res = await fetch(url, { method: "DELETE", headers: headers(false) });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message || `Delete failed (${res.status})`);
    }
}

function renderMatches() {
    matchList.innerHTML = "";
    matchedDocs.forEach((doc) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>$${doc.$id}</strong> &middot; id: ${doc.id ?? "—"} &middot; location: ${doc.location ?? "—"}`;
        matchList.appendChild(li);
    });
    matchSummary.textContent =
    matchedDocs.length === 0
        ? "No rows matched these keys."
        : `${matchedDocs.length} row${matchedDocs.length === 1 ? "" : "s"} matched. Review below before deleting.`;
}

searchBtn.addEventListener("click", async () => {
    clearStatus();
    const queries = buildQueries();

    if (queries.length === 0) {
        setStatus("warning", "Enter at least one value for id or location.");
        return;
    }

    searchBtn.disabled = true;
    setStatus("info", "Searching for matching rows...");
    log(`Searching with queries: ${queries.join(", ")}`);

    try {
        matchedDocs = await fetchDocuments(queries);
        log(`Found ${matchedDocs.length} matching row(s).`);
        renderMatches();
        resultsCard.classList.remove("hidden");
        if (matchedDocs.length === 0) {
            setStatus("warning", "No rows matched. Nothing to delete.");
        } else {
            setStatus("info", `Found ${matchedDocs.length} row(s). Review and confirm deletion below.`);
        }
    } catch (err) {
        log(`Search error: ${err.message}`);
        setStatus("error", `Search failed: ${err.message}`);
    } finally {
        searchBtn.disabled = false;
    }
});

deleteBtn.addEventListener("click", async () => {
    if (matchedDocs.length === 0) return;
    const confirmed = window.confirm(
        `Delete ${matchedDocs.length} row(s) from the "${COLLECTION_ID}" collection? This cannot be undone.`
    );
    if (!confirmed) return;

    deleteBtn.disabled = true;
    setStatus("info", `Deleting ${matchedDocs.length} row(s)...`);
    log(`Starting deletion of ${matchedDocs.length} row(s).`);

    let ok = 0;
    let fail = 0;
    for (const doc of matchedDocs) {
        try {
            await deleteDocument(doc.$id);
            ok++;
            log(`Deleted $${doc.$id}`);
        } catch (err) {
            fail++;
            log(`Failed to delete $${doc.$id}: ${err.message}`);
        }
    }

    deleteBtn.disabled = false;
    matchedDocs = [];
    renderMatches();
    resultsCard.classList.add("hidden");

    if (fail === 0) {
        setStatus("success", `Deleted ${ok} row(s) successfully.`);
    } else {
        setStatus("warning", `Deleted ${ok} row(s); ${fail} failed. See log for details.`);
    }
    log(`Deletion complete. ${ok} ok, ${fail} failed.`);
});

cancelBtn.addEventListener("click", () => {
    matchedDocs = [];
    resultsCard.classList.add("hidden");
    clearStatus();
});

resetBtn.addEventListener("click", () => {
    idValueEl.value = "";
    locationValueEl.value = "";
    matchedDocs = [];
    resultsCard.classList.add("hidden");
    clearStatus();
    idValueEl.focus();
});

log("Ready. Enter your API key and the id/location values to find rows.");