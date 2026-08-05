const express = require("express");
const cors = require("cors");
const connection = require("./database");

const app = express();

app.use(cors());

app.use(express.json());

const deliveryOptions = [
    {
        id: "1",
        deliveryDays: 7
    },
    {
        id: "2",
        deliveryDays: 3
    },
    {
        id: "3",
        deliveryDays: 1
    }
];

app.get("/", (req, res) => {
  res.send("Welcome to Amazon Project");
});

app.get("/products", (req, res) => {
  connection.query(
    `SELECT
        id,
        image,
        name,
        price_cents AS priceCents,
        rating_stars,
        rating_count,
        type,
        size_chart_link
    FROM products;`,
    (err, results) => {
      if (err) {
        console.error(err);
        res.status(500).send("Internal Server Error");
        return;
      }

      const formattedProducts = results.map((product) => {

        return {
            id: product.id,
            image: product.image,
            name: product.name,
            priceCents: product.priceCents,

            rating: {
                stars: Number(product.rating_stars),
                count: product.rating_count
            },

            type: product.type,
            sizeChartLink: product.size_chart_link
        };

    });

      res.json(formattedProducts);
    }
  );
});

app.get("/cart/:user_id", (req, res) => {
    const user_id = req.params.user_id;

    connection.query(
        `SELECT
            cart.user_id,
            cart.product_id AS productId,
            cart.quantity,
            cart.delivery_option_id AS deliveryOptionId,
            products.id,
            products.name,
            products.image,
            products.price_cents AS priceCents,
            products.rating_stars AS ratingStars,
            products.rating_count AS ratingCount
        FROM cart
        JOIN products
        ON cart.product_id = products.id
        WHERE cart.user_id = ?;`,
        [user_id],

        (err, results) => {
            if(err) {
                console.error(err);
                res.status(500).json({
                    message: "Internal Server Error"
                });
                return;
            }

            res.json(results);
        }
    )
});

app.post('/cart', (req, res) => {

    const { user_id, product_id, quantity, delivery_option_id } = req.body;

    connection.query(
        `SELECT * FROM cart
         WHERE user_id = ?
         AND product_id = ?;`,
        [user_id, product_id],

        (err, results) => {

            if (err) {
                console.error(err);
                res.status(500).json({
                    message: "Internal Server Error"
                });
                return;
            }

            if (results.length > 0) {

                connection.query(
                   `UPDATE cart
                    SET quantity = quantity + ?
                    WHERE user_id = ?
                    AND product_id = ?`,
                    [quantity, user_id, product_id],
                    (err, result) => {

                        if (err) {
                            console.error(err);
                            res.status(500).json({
                                message: "Internal Server Error"
                            });
                            return;
                        }

                        res.json({
                            message: "Quantity updated successfully!"
                        })

                    }
                );

            }else {
                connection.query(
                   `INSERT INTO cart(user_id, product_id, quantity, delivery_option_id)
                    VALUES (?, ?, ?, ?)`,
                    [user_id, product_id, quantity, delivery_option_id],
                    (err, result) => {

                        if (err) {
                            console.error(err);
                            res.status(500).json({
                                message: "Internal Server Error"
                            });
                            return;
                        }

                        res.json({
                            message: "Product added to cart!"
                        })

                    }
                );

            }

        }
    );

});

app.delete("/cart/:user_id/:product_id",(req, res) => {
    const user_id = req.params.user_id;
    const product_id = req.params.product_id;

    connection.query(
        `DELETE FROM cart
        WHERE user_id = ?
        AND product_id = ?;`,
        [user_id, product_id],

        (err,results) => {
            if(err) {
                console.error(err);
                res.status(500).json({
                    message: "Internal Server Error"
                });
                return;
            }

            res.json({
                message: "Product removed from cart successfully!"
            });
        }
    )
});

app.put("/cart/delivery-option",(req ,res) => {
    const {user_id, product_id, delivery_option_id} = req.body;

    connection.query(
        `UPDATE cart
        SET delivery_option_id = ?
        WHERE user_id = ?
        AND product_id = ?;`,
        [delivery_option_id, user_id, product_id],

        (err, results) => {
            if(err) {
                console.error(err);
                res.status(500).json({
                    message: "Internal Server Error"
                });
                return;
            }

            res.json({
                message: "Delivery Option updated successfully!"
            });
        }
    )
});

app.post("/orders", async (req, res) => {
    const {user_id} = req.body;
    connection.query(
        `SELECT
            cart.product_id,
            cart.quantity,
            cart.delivery_option_id,
            products.price_cents
        FROM cart
        JOIN products
        ON cart.product_id = products.id
        WHERE cart.user_id = ?;`,
        [user_id],
        (err, results) => {
            if(err) {
                console.error(err);
                res.status(500).send("Internal Server Error");
                return;
            }

            if(results.length === 0) {
                return res.status(400).json({
                    message: "Cart is empty."
                });
            }

            let totalPriceCents = 0;

            results.forEach((item) => {
                totalPriceCents += item.quantity * item.price_cents;
            });

            const orderDate = new Date().toISOString().split("T")[0];

            connection.query(
                `INSERT INTO orders(user_id, order_date, total_price_cents)
                VALUES (?, ?, ?);`,
                [user_id, orderDate, totalPriceCents],
                async (err, result) => {
                    if (err) {
                        console.error(err);
                        res.status(500).send("Internal Server Error");
                        return;
                    }
                    
                    const orderId = result.insertId;
                    
                    try {
                        await Promise.all(
                            results.map((item) => {
                                return new Promise((resolve, reject) => {
                                    const deliveryDate = new Date();

                                    const deliveryOption = deliveryOptions.find(
                                        (option) => Number(option.id) === Number(item.delivery_option_id)
                                    );

                                    deliveryDate.setDate(
                                        deliveryDate.getDate() + deliveryOption.deliveryDays
                                    );

                                    const formattedDeliveryDate = deliveryDate.toISOString().split("T")[0];
                                    connection.query(
                                        `INSERT INTO order_items(order_id, product_id, quantity, delivery_date)
                                        VALUES (?, ?, ?, ?)`,
                                        [orderId, item.product_id, item.quantity, formattedDeliveryDate],
                                        (err, result) => {
                                            if(err) {
                                                reject(err);
                                                return;
                                            }

                                            resolve(result);
                                        }
                                    );
                                });
                            })
                        );

                        connection.query(
                            `DELETE FROM cart
                            WHERE user_id = ?`,
                            [user_id],
                            (err, result) => {
                                if (err) {
                                    console.error(err);
                                    res.status(500).send("Internal Server Error");
                                    return;
                                }

                                res.json({
                                    message: "Order placed successfully!"
                                });
                            }
                        );
                    }
                    catch (err) {
                        console.error(err);
                        res.status(500).send("Internal Server Error");
                    }
                    
                }
            )
        }
    )
});

app.get("/orders/:user_id", (req, res) => {
    const { user_id } = req.params;

    connection.query(
        `SELECT * FROM orders
        WHERE user_id = ?`,
        [user_id],
        (err, results) => {
            if (err) {
                console.error(err);
                res.status(500).send("Internal Server Error");
                return;
            }

            res.json(results);
        }
    )
});

app.get("/order-items/:order_id", (req, res) => {
    const{order_id} = req.params;

    connection.query(
        `SELECT 
            order_items.product_id,
            order_items.quantity, 
            order_items.delivery_date,
            orders.order_date,
            products.name,
            products.image,
            products.price_cents AS priceCents
        FROM order_items
        JOIN products
        ON order_items.product_id = products.id
        JOIN orders
        ON order_items.order_id = orders.order_id
        WHERE order_items.order_id = ?;`,
        [order_id],
        (err, results) => {
            if (err) {
                console.error(err);
                res.status(500).send("Internal Server Error");
                return;
            }

            res.json(results);
        }
    )
});

app.get("/products/search", (req, res) => {
    const { query } = req.query;

    if(!query || query.trim() === ""){
        connection.query(
            `SELECT * FROM products`,
            (err, results) => {
                if(err) {
                    console.error(err);
                    res.status(500).send("Internal Server Error");
                    return;
                }

                res.json(results);
            }
        );

        return;
    }

    connection.query(
        `SELECT *
        FROM products
        WHERE
            name LIKE ?
            OR keywords LIKE ?;`,
        [
            `%${query}%`,
            `%${query}%`
        ],
        (err, results) => {
            if (err) {
                console.error(err);
                res.status(500).send("Internal Server Error");
                return;
            }

            res.json(results);
        }
    );
});
app.listen(3000, () => {
  console.log("Server is running on port 3000");
});