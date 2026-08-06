export let orders = [];
import { API_URL } from "../config.js";

export async function loadOrders() {
    const response = await fetch(`${API_URL}/orders`, {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    });

    orders = await response.json();
}