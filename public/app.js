(function () {
  const joinScreen = document.getElementById("join-screen");
  const chatScreen = document.getElementById("chat-screen");
  const composer = document.getElementById("composer");
  const joinForm = document.getElementById("join-form");
  const messageForm = document.getElementById("message-form");
  const usernameInput = document.getElementById("username-input");
  const messageInput = document.getElementById("message-input");
  const messagesEl = document.getElementById("messages");
  const userListEl = document.getElementById("user-list");
  const onlineCountEl = document.getElementById("online-count");
  const statusText = document.getElementById("status-text");
  const joinError = document.getElementById("join-error");
  const youPill = document.getElementById("you-pill");

  let currentUsername = "";
  let joined = false;
  let shouldStickToBottom = true;

  const socket = io({
    transports: ["websocket", "polling"],
  });

  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function setStatus(text, kind) {
    statusText.textContent = text;
    statusText.classList.remove("connected", "error");
    if (kind) {
      statusText.classList.add(kind);
    }
  }

  function showJoinError(text) {
    if (!text) {
      joinError.hidden = true;
      joinError.textContent = "";
      return;
    }
    joinError.hidden = false;
    joinError.textContent = text;
  }

  function renderUsers(users) {
    onlineCountEl.textContent = String(users.length);
    userListEl.innerHTML = "";
    users.forEach((name) => {
      const li = document.createElement("li");
      li.textContent = name;
      userListEl.appendChild(li);
    });
  }

  function isNearBottom() {
    const threshold = 80;
    return messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < threshold;
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function appendMessage(msg) {
    const li = document.createElement("li");
    const isSystem = msg.username === "System";
    const isOwn = msg.username === currentUsername;
    li.className = "message" + (isSystem ? " system" : "") + (isOwn ? " own" : "");

    if (isSystem) {
      li.textContent = msg.text;
    } else {
      const meta = document.createElement("div");
      meta.className = "message-meta";

      const author = document.createElement("span");
      author.className = "message-author";
      author.textContent = msg.username;

      const time = document.createElement("time");
      time.dateTime = new Date(msg.timestamp).toISOString();
      time.textContent = formatTime(msg.timestamp);

      const text = document.createElement("p");
      text.className = "message-text";
      text.textContent = msg.text;

      meta.append(author, time);
      li.append(meta, text);
    }

    messagesEl.appendChild(li);
    if (shouldStickToBottom) {
      scrollToBottom();
    }
  }

  function enterChat(username) {
    currentUsername = username;
    joined = true;
    joinScreen.classList.add("hidden");
    chatScreen.classList.remove("hidden");
    composer.classList.remove("hidden");
    youPill.classList.remove("hidden");
    youPill.textContent = "You: " + username;
    messageInput.disabled = false;
    messageForm.querySelector("button").disabled = false;
    messageInput.focus();
    setStatus("Connected", "connected");
  }

  socket.on("connect", () => {
    setStatus(joined ? "Connected" : "Choose a username to join", joined ? "connected" : null);
  });

  socket.on("disconnect", () => {
    setStatus("Disconnected — reconnecting…", "error");
    messageInput.disabled = true;
    messageForm.querySelector("button").disabled = true;
  });

  socket.on("history", (messages) => {
    messagesEl.innerHTML = "";
    messages.forEach(appendMessage);
    scrollToBottom();
  });

  socket.on("message", (msg) => {
    shouldStickToBottom = isNearBottom();
    appendMessage(msg);
  });

  socket.on("users", renderUsers);

  socket.on("error", (text) => {
    if (!joined) {
      showJoinError(text);
      return;
    }
    setStatus(text, "error");
    window.setTimeout(() => {
      if (socket.connected) {
        setStatus("Connected", "connected");
      }
    }, 2500);
  });

  joinForm.addEventListener("submit", (event) => {
    event.preventDefault();
    showJoinError("");
    const username = usernameInput.value.trim();
    if (!username) {
      showJoinError("Please enter a username.");
      return;
    }
    socket.emit("join", username);
    enterChat(username);
  });

  messageForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (!text || !joined) {
      return;
    }
    socket.emit("chat", text);
    messageInput.value = "";
    shouldStickToBottom = true;
  });

  messagesEl.addEventListener("scroll", () => {
    shouldStickToBottom = isNearBottom();
  });
})();
