import { orders, loadOrders } from "../data/orders.js";
import { formatCurrency } from "./utils/money.js";
import { formatDate } from "./utils/date.js";
import { cart, loadCart } from "../data/cart.js";
import { API_URL } from "../config.js";

const token = localStorage.getItem("token");

if (!token) {
    window.location.replace("login.html");
}

window.addEventListener("pageshow", () => {
    if (!localStorage.getItem("token")) {
        window.location.replace("login.html");
    }
});

async function loadPage() {
    await loadCart();

    let cartQuantity = 0;

    cart.forEach((item) => {
        cartQuantity += item.quantity;
    });

    document.querySelector(".cart-quantity").innerHTML = cartQuantity;

    await loadOrders();

    renderOrders();
}

loadPage();

async function renderOrders() {
    let ordersHTML = "";

    for (const order of orders) {
        const response = await fetch(
            `${API_URL}/order-items/${order.order_id}`,
            {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            }
        );

        const orderItems = await response.json();

        let orderItemsHTML = "";

        orderItems.forEach((item) => {
            orderItemsHTML += `
                <div class="product-image-container">
                    <img src="${item.image}">
                </div>

                <div class="product-details">
                    <div class="product-name">
                        ${item.name}
                    </div>

                    <div class="product-delivery-date">
                        Arriving on: ${formatDate(item.delivery_date)}
                    </div>

                    <div class="product-quantity">
                        Quantity: ${item.quantity}
                    </div>

                    <button class="buy-again-button button-primary">
                        <img class="buy-again-icon" src="images/icons/buy-again.png">
                        <span class="buy-again-message">Buy it again</span>
                    </button>
                </div>

                <div class="product-actions">
                    <a href="tracking.html?orderId=${order.order_id}&productId=${item.product_id}">
                        <button class="track-package-button button-secondary">
                            Track package
                        </button>
                    </a>
                </div>
            `;
        });

        ordersHTML += `
            <div class="order-container">

                <div class="order-header">
                    <div class="order-header-left-section">
                        <div class="order-date">
                            <div class="order-header-label">Order Placed:</div>
                            <div>${formatDate(order.order_date)}</div>
                        </div>

                        <div class="order-total">
                            <div class="order-header-label">Total:</div>
                            <div>$${formatCurrency(order.total_price_cents)}</div>
                        </div>
                    </div>

                    <div class="order-header-right-section">
                        <div class="order-header-label">Order ID:</div>
                        <div>${order.order_id}</div>
                    </div>
                </div>

                <div class="order-details-grid">
                    ${orderItemsHTML}
                </div>

            </div>
            `;
    }

    document.querySelector(".orders-grid").innerHTML = ordersHTML;
}