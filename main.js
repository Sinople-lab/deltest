import {
    Client,
    Databases,
    Query
} from "https://cdn.jsdelivr.net/npm/appwrite@17.0.0/+esm";

const client = new Client()
    .setEndpoint("https://nyc.cloud.appwrite.io/v1")
    .setProject("6a63e18100085b593580");

const databases = new Databases(client);

const DATABASE_ID = "6a63e1ae0013c0f82c8e";
const COLLECTION_ID = "shelly";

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

function renderMatches() {
    matchList.innerHTML = "";
    matchedDocs.forEach((doc) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${doc.id}</strong> &middot; id: ${doc.id ?? "—"} &middot; location: ${doc.location ?? "—"}`;
        matchList.appendChild(li);
    });
    matchSummary.textContent =
    matchedDocs.length === 0
        ? "No rows matched these keys."
        : `${matchedDocs.length} row${matchedDocs.length === 1 ? "" : "s"} matched. Review below before deleting.`;
}

searchBtn.addEventListener("click", async () => {
    clearStatus();
    const queries = [];

    if (idValueEl.value.trim()) {
        queries.push(Query.equal("id", idValueEl.value.trim()));
    }
    if (locationValueEl.value.trim()) {
        queries.push(Query.equal("location", locationValueEl.value.trim()));
    }
    if (queries.length === 0) {
        setStatus("warning", "Enter at least one value.");
        return;
    }
    searchBtn.disabled = true;

    try {
        const response = await databases.listDocuments(
            DATABASE_ID,
            COLLECTION_ID,
            queries
        );

        matchedDocs = response.documents;
        renderMatches();
        resultsCard.classList.remove("hidden");

        setStatus(
            matchedDocs.length
                ? "success"
                : "warning",
            `${matchedDocs.length} matching document(s).`
        );
        log(`Found ${matchedDocs.length} documents.`);
    }
    catch (err) {
        console.error(err);
        log(err.message);
        setStatus("error", err.message);
    }
    finally {
        searchBtn.disabled = false;
    }
});

deleteBtn.addEventListener("click", async () => {

    if (!matchedDocs.length)
        return;
    if (!confirm(`Delete ${matchedDocs.length} document(s)?`))
        return;

    deleteBtn.disabled = true;
    let deleted = 0;

    for (const doc of matchedDocs) {
        try {
            await databases.deleteDocument(
                DATABASE_ID,
                COLLECTION_ID,
                doc.$id
            );
            deleted++;
            log(`Deleted ${doc.id}`);
        }
        catch (err) {
            log(`Couldn't delete ${doc.id}`);
            console.error(err);
        }
    }

    matchedDocs = [];
    renderMatches();
    resultsCard.classList.add("hidden");
    deleteBtn.disabled = false;

    setStatus(
        "success",
        `${deleted} document(s) deleted.`
    );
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

log("Ready. Enter an id or location to search for documents.");
