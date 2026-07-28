const state = {
    currentMode: "text",
    isDark: true,
    attachedImage: null,
    attachedImageURL: null,
    isSending: false,
    messages: []
};

const DOM = {
    html: document.documentElement,
    themeToggle: document.getElementById("themeToggle"),
    modePill: document.getElementById("modePill"),
    modePillText: document.getElementById("modePillText"),
    welcomeScreen: document.getElementById("welcomeScreen"),
    messagesContainer: document.getElementById("messagesContainer"),
    chatMain: document.getElementById("chatMain"),
    messageInput: document.getElementById("messageInput"),
    sendBtn: document.getElementById("sendBtn"),
    attachBtn: document.getElementById("attachBtn"),
    fileInput: document.getElementById("fileInput"),
    imagePreview: document.getElementById("imagePreview"),
    previewImg: document.getElementById("previewImg"),
    removeImageBtn: document.getElementById("removeImageBtn"),
    inputBox: document.getElementById("inputBox")
};

function init() {
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    } else {
        document.querySelector('script[src*="lucide"]')
            ?.addEventListener("load", () => lucide.createIcons());
    }
    setupEventListeners();
    autoResizeTextarea();
}

function setupEventListeners() {
    DOM.themeToggle.addEventListener("click", toggleTheme);
    DOM.messageInput.addEventListener("focus", () => DOM.inputBox.classList.add("focused"));
    DOM.messageInput.addEventListener("blur", () => DOM.inputBox.classList.remove("focused"));

    DOM.messageInput.addEventListener("input", () => {
        autoResizeTextarea();
        updateSendButton();
        detectMode();
    });

    DOM.messageInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    DOM.sendBtn.addEventListener("click", sendMessage);
    DOM.attachBtn.addEventListener("click", () => DOM.fileInput.click());
    DOM.fileInput.addEventListener("change", handleFileSelect);
    DOM.removeImageBtn.addEventListener("click", removeAttachedImage);

    document.querySelectorAll(".suggestion-card").forEach((card) => {
        card.addEventListener("click", () => {
            DOM.messageInput.value = card.getAttribute("data-text");
            state.currentMode = card.getAttribute("data-mode");
            updateModePill();
            autoResizeTextarea();
            updateSendButton();
            DOM.messageInput.focus();
        });
    });
}

function toggleTheme() {
    state.isDark = !state.isDark;
    DOM.html.classList.toggle("dark", state.isDark);
    DOM.html.classList.toggle("light", !state.isDark);
}

function detectMode() {
    const text = DOM.messageInput.value.toLowerCase().trim();
    if (state.attachedImage) { setMode("diagnose"); return; }
    const kw = ["generate", "draw", "create image", "make image", "show me a picture"];
    if (kw.some(k => text.includes(k))) { setMode("generate"); return; }
    setMode("text");
}

function setMode(mode) {
    if (state.currentMode === mode) return;
    state.currentMode = mode;
    updateModePill();
}

function updateModePill() {
    const pill = DOM.modePill;
    pill.classList.remove("mode-text", "mode-diagnose", "mode-generate");
    const cfg = {
        text:     { label: "Text Mode", cls: "mode-text",     icon: "message-square" },
        diagnose: { label: "Diagnose",  cls: "mode-diagnose", icon: "stethoscope" },
        generate: { label: "Generate",  cls: "mode-generate", icon: "sparkles" }
    };
    const c = cfg[state.currentMode];
    pill.classList.add(c.cls);
    DOM.modePillText.textContent = c.label;
    const iconEl = pill.querySelector("svg");
    if (iconEl) { iconEl.setAttribute("data-lucide", c.icon); if (typeof lucide !== "undefined") lucide.createIcons(); }
}

function updateSendButton() {
    DOM.sendBtn.disabled = !DOM.messageInput.value.trim() && !state.attachedImage;
}

function autoResizeTextarea() {
    DOM.messageInput.style.height = "auto";
    DOM.messageInput.style.height = Math.min(DOM.messageInput.scrollHeight, 160) + "px";
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)) {
        alert("Please upload a JPG, PNG, WebP, or GIF image."); return;
    }
    state.attachedImage = file;
    if (state.attachedImageURL) URL.revokeObjectURL(state.attachedImageURL);
    state.attachedImageURL = URL.createObjectURL(file);
    DOM.previewImg.src = state.attachedImageURL;
    DOM.imagePreview.style.display = "block";
    setMode("diagnose");
    updateSendButton();
}

function removeAttachedImage() {
    state.attachedImage = null;
    if (state.attachedImageURL) { URL.revokeObjectURL(state.attachedImageURL); state.attachedImageURL = null; }
    DOM.previewImg.src = "";
    DOM.imagePreview.style.display = "none";
    DOM.fileInput.value = "";
    detectMode();
    updateSendButton();
}

async function sendMessage() {
    if (state.isSending) return;
    const text = DOM.messageInput.value.trim();
    if (!text && !state.attachedImage) return;

    state.isSending = true;
    DOM.sendBtn.disabled = true;

    DOM.welcomeScreen.style.display = "none";
    DOM.messagesContainer.style.display = "flex";

    const mode = state.currentMode;
    const fileToSend = state.attachedImage;

    const userMsg = { role: "user", text, image: state.attachedImageURL };
    state.messages.push(userMsg);
    renderMessage(userMsg);

    DOM.messageInput.value = "";
    autoResizeTextarea();
    removeAttachedImage();

    showTypingIndicator();

    try {
        let aiMsg;

        /* ------------------------------------------------------------------
         * BLACK BOX CALL — disease_pred()
         * JS sends the image to /api/diagnose (Flask).
         * Flask saves it to temp/, calls disease_pred(img_path) → "healthy plant",
         * and returns the prediction string back here.
         * ------------------------------------------------------------------ */
        if (mode === "diagnose" && fileToSend) {
            const formData = new FormData();
            formData.append("image", fileToSend);
            const res = await fetch("/api/diagnose", { method: "POST", body: formData });
            if (!res.ok) throw new Error(`Diagnose error: ${res.status}`);
            const data = await res.json();
            aiMsg = { role: "ai", text: `Diagnosis: ${data.prediction}`, image: data.image_url || null };

        /* ------------------------------------------------------------------
         * BLACK BOX CALL — generate_img()
         * JS sends the prompt to /api/generate (Flask).
         * Flask calls generate_img(prompt) → saves image to temp/ → returns path.
         * JS displays the generated image from /temp/<filename>.
         * ------------------------------------------------------------------ */
        } else if (mode === "generate") {
            const res = await fetch("/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt: text })
            });
            if (!res.ok) throw new Error(`Generate error: ${res.status}`);
            const data = await res.json();
            aiMsg = { role: "ai", text: "Here's your generated image:", image: data.image_url };

        } else {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: text, mode })
            });
            if (!res.ok) throw new Error(`Chat error: ${res.status}`);
            const data = await res.json();
            aiMsg = { role: "ai", text: data.response };
        }

        hideTypingIndicator();
        state.messages.push(aiMsg);
        renderMessage(aiMsg);

    } catch (err) {
        hideTypingIndicator();
        renderMessage({ role: "ai", text: "Sorry, something went wrong. Please try again." });
        console.error("API error:", err);
    }

    state.isSending = false;
    updateSendButton();
}

function renderMessage(msg) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${msg.role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.innerHTML = `<i data-lucide="${msg.role === "ai" ? "leaf" : "user"}"></i>`;

    const bubbleWrap = document.createElement("div");

    if (msg.image) {
        const imgBox = document.createElement("div");
        imgBox.className = "message-image";
        imgBox.innerHTML = `<img src="${msg.image}" alt="Plant image">`;
        bubbleWrap.appendChild(imgBox);
    }

    if (msg.text) {
        const bubble = document.createElement("div");
        bubble.className = "message-bubble markdown-body";
        bubble.innerHTML = renderMarkdown(msg.text);
        bubbleWrap.appendChild(bubble);
    }

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubbleWrap);
    DOM.messagesContainer.appendChild(wrapper);

    if (typeof lucide !== "undefined") lucide.createIcons();
    DOM.chatMain.scrollTop = DOM.chatMain.scrollHeight;
}

function showTypingIndicator() {
    const el = document.createElement("div");
    el.className = "message ai";
    el.id = "typingIndicator";
    el.innerHTML = `
        <div class="message-avatar"><i data-lucide="leaf"></i></div>
        <div class="message-bubble">
            <div class="typing-indicator"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
        </div>`;
    DOM.messagesContainer.appendChild(el);
    if (typeof lucide !== "undefined") lucide.createIcons();
    DOM.chatMain.scrollTop = DOM.chatMain.scrollHeight;
}

function renderMarkdown(text) {
    let html = text || "";

    if (typeof marked !== "undefined") {
        html = marked.parse(html, {
            gfm: true,
            breaks: true,
            headerIds: false,
            mangle: false
        });
    } else {
        html = html
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\n/g, "<br>");
    }

    if (typeof DOMPurify !== "undefined") {
        html = DOMPurify.sanitize(html);
    }

    return html;
}

function hideTypingIndicator() {
    document.getElementById("typingIndicator")?.remove();
}

document.addEventListener("DOMContentLoaded", init);