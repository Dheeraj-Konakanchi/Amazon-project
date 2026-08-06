import { formatDate } from "./utils/date.js";
import { cart, loadCart, calculateCartQuantity } from "../data/cart.js";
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

const url = new URL(window.location.href);

const orderId = url.searchParams.get("orderId");
const productId = url.searchParams.get("productId");

async function loadPage() {
    await loadCart();

    document.querySelector(".cart-quantity").innerHTML =
        calculateCartQuantity();

    
        const response = await fetch(
            `${API_URL}/order-items/${orderId}`,
            {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            }
        );

        const orderItems = await response.json();

        const product = orderItems.find(
            item => item.product_id === productId
        );

        console.log(product);

        const today = new Date();
        const orderDate = new Date(product.order_date);
        const deliveryDate = new Date(product.delivery_date);

        const totalTime = deliveryDate - orderDate;
        const elapsedTime = today - orderDate;

        let progressPercent = (elapsedTime / totalTime) * 100;

        progressPercent = Math.max(0, Math.min(progressPercent, 100));

        let preparingClass = "";
        let shippedClass = "";
        let deliveredClass = "";

        if (progressPercent < 50) {
            preparingClass = "current-status";
        } else if (progressPercent < 100) {
            shippedClass = "current-status";
        } else {
            deliveredClass = "current-status";
        }

        const trackingHTML = `
            <a class="back-to-orders-link link-primary" href="orders.html">
                View all orders
            </a>

            <div class="delivery-date">
                Arriving on ${formatDate(product.delivery_date)}
            </div>

            <div class="product-info">
                ${product.name}
            </div>

            <div class="product-info">
                Quantity: ${product.quantity}
            </div>

            <img class="product-image" src="${product.image}">

            <div class="progress-labels-container">
                <div class="progress-label ${preparingClass}">
                    Preparing
                </div>

                <div class="progress-label ${shippedClass}">
                    Shipped
                </div>

                <div class="progress-label ${deliveredClass}">
                    Delivered
                </div>
            </div>

            <div class="progress-bar-container">
                <div
                    class="progress-bar"
                    style="width: ${progressPercent}%;">
                </div>
            </div>
        `;

        document.querySelector(".js-order-tracking").innerHTML = trackingHTML;
}

loadPage();

