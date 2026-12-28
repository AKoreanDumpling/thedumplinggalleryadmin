const ADMIN_API = "api.akoreandumpling.ca";

const statusEl = document.getElementById("status");
const jsonEditor = document.getElementById("json-editor");
const newFolderInput = document.getElementById("new-folder-input");
const uploadFolderInput = document.getElementById("upload-folder-input");
const fileInput = document.getElementById("file-input");
const foldersList = document.getElementById("folders-list");
const objectsList = document.getElementById("objects-list");

function setStatus(msg) {
  statusEl.textContent = msg;
}

async function loadJson() {
  setStatus("Loading JSON...");
  const res = await fetch(`${ADMIN_API}/gallery/admin/albums`);
  if (!res.ok) {
    setStatus(`Error loading JSON: ${res.status}`);
    return;
  }
  const data = await res.json();
  jsonEditor.value = JSON.stringify(data, null, 2);
  setStatus("JSON loaded.");
}

async function saveJson() {
  setStatus("Saving JSON...");
  let parsed;
  try {
    parsed = JSON.parse(jsonEditor.value);
  } catch (e) {
    setStatus("Invalid JSON: " + e.message);
    return;
  }

  const res = await fetch(`${ADMIN_API}/gallery/admin/albums`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
  });

  setStatus(res.ok ? "JSON saved." : `Save failed: ${res.status}`);
}

async function refreshObjects() {
  setStatus("Loading bucket items...");
  const res = await fetch(`${ADMIN_API}/gallery/admin/objects`);
  if (!res.ok) {
    setStatus(`Error listing objects: ${res.status}`);
    return;
  }
  const { keys = [], folders = [] } = await res.json();

  foldersList.innerHTML = "";
  folders.forEach((folder) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    label.textContent = folder + " ";

    const delBtn = document.createElement("button");
    delBtn.textContent = "Delete Folder";
    delBtn.onclick = () => deleteFolder(folder);

    row.appendChild(label);
    row.appendChild(delBtn);
    foldersList.appendChild(row);
  });

  objectsList.textContent = keys.join("\n");
  setStatus("Bucket items updated.");
}

async function createFolder() {
  const folder = newFolderInput.value.trim();
  if (!folder) return;

  const res = await fetch(`${ADMIN_API}/gallery/admin/folder`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });

  setStatus(res.ok ? `Created ${folder}` : `Create failed: ${res.status}`);
  newFolderInput.value = "";
  await refreshObjects();
}

async function deleteFolder(folder) {
  const res = await fetch(`${ADMIN_API}/gallery/admin/folder?prefix=${encodeURIComponent(folder)}`, {
    method: "DELETE",
  });
  setStatus(res.ok ? `Deleted ${folder}` : `Delete failed: ${res.status}`);
  await refreshObjects();
}

async function uploadFiles() {
  const files = fileInput.files;
  if (!files || files.length === 0) return;

  const folder = uploadFolderInput.value.trim();
  for (const file of files) {
    const form = new FormData();
    form.append("folder", folder);
    form.append("file", file);

    const res = await fetch(`${ADMIN_API}/gallery/admin/upload`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      setStatus(`Failed uploading ${file.name}: ${res.status}`);
      return;
    }
  }

  fileInput.value = "";
  setStatus("Upload complete.");
  await refreshObjects();
}

document.getElementById("load-json-btn").onclick = loadJson;
document.getElementById("save-json-btn").onclick = saveJson;
document.getElementById("create-folder-btn").onclick = createFolder;
document.getElementById("refresh-objects-btn").onclick = refreshObjects;
document.getElementById("upload-btn").onclick = uploadFiles;

loadJson();
refreshObjects();
