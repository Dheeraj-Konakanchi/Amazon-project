const express = require("express");

const app = express();

app.get("/", (req, res) => {
    res.send("Welcome to Amazon Project")
});

app.get("/products", (req, res) => [
    res.json([
        {
            id: 1,
            name: "Black T-Shirt",
            price: 799
        },
        {
            id: 2,
            name: "Running Shoes",
            price: 2499
        }
    ])
]);

app.listen(3000, () => {
    console.log("Server is running on port 3000");
});