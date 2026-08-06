import { API_URL } from "../config.js";

const createAccountButton = document.querySelector(".js-create-account-button");

createAccountButton.addEventListener("click", async () => {
    const name = document.querySelector(".js-name-input").value;
    const email = document.querySelector(".js-email-input").value;
    const password = document.querySelector(".js-password-input").value;

    const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            name,
            email,
            password
        })
    });

    const data = await response.json();

    if (response.ok) {
        alert("Account created successfully!");

        window.location.href = "login.html";
    } else {
        alert(data.message);
    }
});