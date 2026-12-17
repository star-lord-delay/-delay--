
const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const message = document.getElementById("message");
const registerLink = document.getElementById("registerLink");
const forgotPasswordLink = document.getElementById("forgotPasswordLink");

// パスワードの表示・非表示
togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";

  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.textContent = isHidden ? "非表示" : "表示";
  togglePassword.setAttribute(
    "aria-label",
    isHidden ? "パスワードを非表示" : "パスワードを表示"
  );
  togglePassword.setAttribute("aria-pressed", String(isHidden));
});

// ログイン処理
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  message.classList.remove("success");
  message.textContent = "";

  if (!email || !password) {
    message.textContent =
      "メールアドレスとパスワードを入力してください。";
    return;
  }

  if (password.length < 8) {
    message.textContent =
      "パスワードは8文字以上で入力してください。";
    return;
  }

  const loginButton = loginForm.querySelector('button[type="submit"]');

  if (loginButton) {
    loginButton.disabled = true;
  }

  message.textContent = "ログインを確認しています。";

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      message.textContent =
        data.message || "ログインに失敗しました。";
      return;
    }

  message.textContent = "ログインしました。";
  message.classList.add("success");

// ログインしたユーザーの権限によって画面を分ける
const roleId = Number(data.user.role_id);

if (roleId === 1) {
  // 学生
  window.location.href = "home.html";

} else if (roleId > 1) {
  // 管理者
  window.location.href = "admin-home.html";

} else {
  // 権限が確認できない場合
  message.classList.remove("success");
  message.textContent = "ユーザーの権限を確認できませんでした。";
}
  } catch (error) {
    console.error("ログインエラー:", error);
    message.textContent =
      "接続できません。ネットワークの状態を確認してください。";
  } finally {
    if (loginButton) {
      loginButton.disabled = false;
    }
  }
});

// 新規登録画面へ移動
registerLink.addEventListener("click", (event) => {
  event.preventDefault();
  window.location.href = "register.html";
});

// パスワードリセット申請画面へ移動
if (forgotPasswordLink) {
  forgotPasswordLink.addEventListener("click", (event) => {
    event.preventDefault();
    window.location.href = "forgot-password.html";
  });
}