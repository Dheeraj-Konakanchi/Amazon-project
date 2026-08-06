import { API_URL } from "../config.js";

const signInButton = document.querySelector(".js-signin-button");
signInButton.addEventListener("click", async () => {
    const email = document.querySelector(".js-email-input").value;
    const password = document.querySelector(".js-password-input").value;
    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email,
            password
        })
    });
    const data = await response.json();
    
    if (response.ok) {
        localStorage.setItem("token", data.token);

        window.location.href = "amazon.html";
    } else {
        alert(data.message);
    }
});