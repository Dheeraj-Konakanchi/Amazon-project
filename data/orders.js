export let orders = [];

export async function loadOrders() {
    const response = await fetch("http://localhost:3000/orders", {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    });

    orders = await response.json();
}