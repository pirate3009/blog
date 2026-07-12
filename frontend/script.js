const API_URL = "http://localhost:5000";

let token = null;
let currentUserId = null;
let currentUserName = null;

/* ============================================
   TOASTS
   ============================================ */
function showToast(message, type = "default") {
    const stack = document.getElementById("toast-stack");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    stack.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("leaving");
        setTimeout(() => toast.remove(), 250);
    }, 3200);
}

/* ============================================
   TAB SWITCHING (login / register) — guest state only
   ============================================ */
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const loginPanel = document.getElementById("login-panel");
const registerPanel = document.getElementById("register-panel");

tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    tabLogin.setAttribute("aria-selected", "true");
    tabRegister.setAttribute("aria-selected", "false");
    loginPanel.classList.add("active");
    registerPanel.classList.remove("active");
});

tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    tabRegister.setAttribute("aria-selected", "true");
    tabLogin.setAttribute("aria-selected", "false");
    registerPanel.classList.add("active");
    loginPanel.classList.remove("active");
});

/* ============================================
   SESSION STATE — switches the page between
   guest view and writer view
   ============================================ */
function enterWriterView(name, userId) {
    currentUserId = userId;
    currentUserName = name;

    document.getElementById("guest-panel").classList.add("hidden");
    document.getElementById("writer-bar").classList.remove("hidden");
    document.getElementById("compose-section").classList.remove("hidden");

    document.getElementById("writer-name").innerText = name;
    document.getElementById("writer-initial").innerText = name.charAt(0).toUpperCase();
}

function enterGuestView() {
    token = null;
    currentUserId = null;
    currentUserName = null;

    document.getElementById("guest-panel").classList.remove("hidden");
    document.getElementById("writer-bar").classList.add("hidden");
    document.getElementById("compose-section").classList.add("hidden");

    localStorage.removeItem("desk_session");
}

function saveSession(sessionToken, name, userId) {
    token = sessionToken;
    localStorage.setItem("desk_session", JSON.stringify({ token: sessionToken, name, userId }));
}

function restoreSession() {
    const raw = localStorage.getItem("desk_session");
    if (!raw) return;

    try {
        const session = JSON.parse(raw);
        token = session.token;
        enterWriterView(session.name, session.userId);
    } catch {
        localStorage.removeItem("desk_session");
    }
}

document.getElementById("signout-btn").addEventListener("click", () => {
    enterGuestView();
    showToast("Signed out.", "default");
});

/* ============================================
   REGISTER
   ============================================ */
document.getElementById("register-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const name = document.getElementById("reg-name").value;
    const email = document.getElementById("reg-email").value;
    const password = document.getElementById("reg-password").value;

    btn.disabled = true;
    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });

        const data = await res.json();

        if (!res.ok) {
            showToast(data.message, "error");
            return;
        }

        showToast("Account created — now sign in.", "success");
        tabLogin.click();
        document.getElementById("login-email").value = email;
    } catch (error) {
        showToast("Could not reach the server.", "error");
        console.error(error);
    } finally {
        btn.disabled = false;
    }
});

/* ============================================
   LOGIN
   ============================================ */
document.getElementById("login-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    btn.disabled = true;
    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (!res.ok) {
            showToast(data.message, "error");
            return;
        }

        saveSession(data.token, data.name, data._id);
        enterWriterView(data.name, data._id);
        showToast(`Welcome back, ${data.name}.`, "success");
        loadPosts();
    } catch (error) {
        showToast("Could not reach the server.", "error");
        console.error(error);
    } finally {
        btn.disabled = false;
    }
});

/* ============================================
   CREATE POST
   ============================================ */
document.getElementById("create-post-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const title = document.getElementById("post-title").value;
    const content = document.getElementById("post-content").value;

    if (!title || !content) {
        showToast("Title and content are both required.", "error");
        return;
    }

    btn.disabled = true;
    try {
        const res = await fetch(`${API_URL}/posts`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ title, content })
        });

        const data = await res.json();

        if (!res.ok) {
            showToast(data.message, "error");
            return;
        }

        showToast("Entry published.", "success");
        document.getElementById("post-title").value = "";
        document.getElementById("post-content").value = "";
        loadPosts();
    } catch (error) {
        showToast("Could not reach the server.", "error");
        console.error(error);
    } finally {
        btn.disabled = false;
    }
});

/* ============================================
   LOAD / RENDER POSTS
   ============================================ */
function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function renderPosts(posts) {
    const list = document.getElementById("posts-list");

    if (!posts.length) {
        list.innerHTML = `<p class="empty-state">No entries yet — be the first to write one.</p>`;
        return;
    }

    list.innerHTML = posts.map(post => {
        const isOwner = currentUserId && post.author === currentUserId;
        const authorLabel = post.author ? post.author.slice(-6) : "unsigned";

        return `
            <article class="post-card" data-post-id="${post._id}">
                <div class="view-mode">
                    <h3 class="post-title">${escapeHtml(post.title)}</h3>
                    <p class="post-content">${escapeHtml(post.content)}</p>
                    <div class="post-meta">
                        <div class="post-meta-left">
                            <span>${formatDate(post.createdAt)}</span>
                            <span class="author-chip ${isOwner ? "mine" : ""}">#${authorLabel}</span>
                        </div>
                        ${isOwner ? `
                            <div class="post-actions">
                                <button class="btn btn-subtle btn-small" data-edit-id="${post._id}">Edit</button>
                                <button class="btn btn-danger btn-small" data-delete-id="${post._id}">Delete</button>
                            </div>
                        ` : ""}
                    </div>
                </div>
            </article>
        `;
    }).join("");

    document.querySelectorAll("[data-delete-id]").forEach(btn => {
        btn.addEventListener("click", () => deletePost(btn.dataset.deleteId));
    });

    document.querySelectorAll("[data-edit-id]").forEach(btn => {
        btn.addEventListener("click", () => enterEditMode(btn.dataset.editId, posts));
    });
}

async function loadPosts() {
    const btn = document.getElementById("load-posts-btn");
    btn.disabled = true;
    try {
        const res = await fetch(`${API_URL}/posts`);
        const data = await res.json();

        if (!res.ok) {
            showToast(data.message || "Failed to load entries.", "error");
            return;
        }

        renderPosts(data);
    } catch (error) {
        document.getElementById("posts-list").innerHTML =
            `<p class="empty-state">Could not reach the server.</p>`;
        console.error(error);
    } finally {
        btn.disabled = false;
    }
}

document.getElementById("load-posts-btn").addEventListener("click", loadPosts);

/* ============================================
   INLINE EDIT
   ============================================ */
function enterEditMode(id, posts) {
    const post = posts.find(p => p._id === id);
    if (!post) return;

    const card = document.querySelector(`[data-post-id="${id}"] .view-mode`);
    card.innerHTML = `
        <input type="text" class="edit-title" value="${escapeHtml(post.title)}">
        <textarea class="edit-content" rows="4">${escapeHtml(post.content)}</textarea>
        <div class="edit-actions">
            <button class="btn btn-subtle btn-small" data-cancel-id="${id}">Cancel</button>
            <button class="btn btn-primary btn-small" data-save-id="${id}">Save changes</button>
        </div>
    `;

    card.querySelector(`[data-cancel-id]`).addEventListener("click", loadPosts);
    card.querySelector(`[data-save-id]`).addEventListener("click", () => saveEdit(id, card));
}

async function saveEdit(id, cardEl) {
    const title = cardEl.querySelector(".edit-title").value;
    const content = cardEl.querySelector(".edit-content").value;

    if (!title || !content) {
        showToast("Title and content can't be empty.", "error");
        return;
    }

    try {
        const res = await fetch(`${API_URL}/posts/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ title, content })
        });

        const data = await res.json();

        if (!res.ok) {
            showToast(data.message, "error");
            return;
        }

        showToast("Entry updated.", "success");
        loadPosts();
    } catch (error) {
        showToast("Could not reach the server.", "error");
        console.error(error);
    }
}

/* ============================================
   DELETE POST
   ============================================ */
async function deletePost(id) {
    try {
        const res = await fetch(`${API_URL}/posts/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });

        const data = await res.json();

        if (!res.ok) {
            showToast(data.message, "error");
            return;
        }

        showToast("Entry deleted.", "success");
        loadPosts();
    } catch (error) {
        showToast("Could not reach the server.", "error");
        console.error(error);
    }
}

/* ============================================
   INITIAL LOAD
   ============================================ */
restoreSession();
loadPosts();