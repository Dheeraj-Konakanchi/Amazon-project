import { loadProducts, loadProductsFetch } from '../data/products.js';
import { renderOrderSummary } from './checkout/orderSummary.js';
import { renderPaymentSummary } from './checkout/paymentSummary.js';
import { loadCart, calculateCartQuantity } from '../data/cart.js';

const token = localStorage.getItem("token");

if (!token) {
    window.location.replace("login.html");
}

window.addEventListener("pageshow", () => {
    if (!localStorage.getItem("token")) {
        window.location.replace("login.html");
    }
});

function updateCheckoutHeader() {
    document.querySelector('.js-return-to-home-link').innerHTML =
        `${calculateCartQuantity()} items`;
}

async function loadPage(){
    try{
        await loadProductsFetch();
        await loadCart();

        renderOrderSummary();
        renderPaymentSummary();
        updateCheckoutHeader();
        
    } catch (error) {
        console.log('Unexpected error. Please try again later.');
    }
}
loadPage();
/*
Promise.all([
    loadProductsFetch(),
    new Promise((resolve) =>{
        loadCart(() => {
            resolve();
        });
    })
]).then(() => {
    renderOrderSummary();
    renderPaymentSummary();
})
*/

/*
new Promise((resolve) => {
    
    loadProducts(() => {
        resolve();
    });
}).then(()=>{
    return new Promise((resolve) =>{
        loadCart(() => {
            resolve();
        });
    });
}).then(() => {
    renderOrderSummary();
    renderPaymentSummary();
});
*/


/*
loadProducts(() => {
    loadCart(() => {
        renderOrderSummary();
        renderPaymentSummary();
    });
});
*/