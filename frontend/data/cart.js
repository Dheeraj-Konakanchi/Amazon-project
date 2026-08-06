export let cart = JSON.parse(localStorage.getItem('cart'));
import { API_URL } from "../config.js";

if(!cart){
    cart = [{
        productId: 'e43638ce-6aa0-4b85-b27f-e1d07eb678c6',
        quantity: 2,
        deliveryOptionId: '1'
    },{
        productId: '15b6fc6f-327a-4ec4-896f-486349e85a3d',
        quantity: 1,
        deliveryOptionId: '2'
    }];
}


function saveTostorage() {
    localStorage.setItem('cart',JSON.stringify(cart));
}

export async function addToCart(productId){
    console.log("addToCart called", productId);
    console.log("Sending request...");

    const response = await fetch(`${API_URL}/cart`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
            product_id: productId,
            quantity: 1,
            delivery_option_id: "1"
        })
    });

    console.log(response.status);
    console.log(response.ok);

    console.log("Request completed");

    const data = await response.json();
    console.log(data);

    await loadCart();
    
}

export function removeFromCart(productId){
    const newCart = [];

    cart.forEach((cartItem) => {
        if(cartItem.productId != productId){
            newCart.push(cartItem);
        }
    });

    cart = newCart;

    saveTostorage();
}

export function updateDeliveryOption(productId, deliveryOptionId){
    let matchingItem;

    cart
    .forEach((cartItem) => {
        if(productId === cartItem.productId){
            matchingItem = cartItem;
        }
    });

    matchingItem.deliveryOptionId = deliveryOptionId;

    saveTostorage();
}

export async function loadCart() {

    const response = await fetch(`${API_URL}/cart`, {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    });

    cart = await response.json();

    console.log(cart);
}

export function calculateCartQuantity() {
    let totalItems = 0;

    cart.forEach((cartItem) => {
        totalItems += cartItem.quantity;
    });

    return totalItems;
}