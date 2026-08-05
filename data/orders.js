export let orders = [];

export async function loadOrders() {
    const response = await fetch("http://localhost:3000/orders/1");

    orders = await response.json();
}