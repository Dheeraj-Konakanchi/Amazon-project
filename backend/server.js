require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connection = require("./database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

console.log("JWT_SECRET =", process.env.JWT_SECRET);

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

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                message: "Invalid token."
            });
        }

        req.user = user;
        next();
    });
}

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

app.get("/cart", authenticateToken, (req, res) => {
    const user_id = req.user.user_id;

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

app.post('/cart',authenticateToken, (req, res) => {

    const user_id = req.user.user_id;

    const { product_id, quantity, delivery_option_id } = req.body;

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

app.delete("/cart/:product_id", authenticateToken, (req, res) => {
    const user_id = req.user.user_id;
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

app.put("/cart/delivery-option", authenticateToken, (req ,res) => {
    const user_id = req.user.user_id;
    const { product_id, delivery_option_id} = req.body;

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

app.post("/orders", authenticateToken, async (req, res) => {
    const user_id = req.user.user_id;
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

                                    if (!deliveryOption) {
                                        return reject(new Error("Invalid delivery option."));
                                    }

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

app.get("/orders", authenticateToken, (req, res) => {
    const  user_id  = req.user.user_id;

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

app.get("/order-items/:order_id", authenticateToken, (req, res) => {
    const user_id = req.user.user_id;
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
        WHERE order_items.order_id = ?
        AND orders.user_id = ?;`,
        [order_id, user_id],
        (err, results) => {
            if (err) {
                console.error(err);
                res.status(500).send("Internal Server Error");
                return;
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: "Order not found."
                });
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

app.post("/signup", async(req, res) => {
    const { name, email, password } = req.body;

    connection.query(
        `SELECT * FROM users
        WHERE email = ?`,
        [email],
        async (err, results) => {
            if(results.length > 0){
                return res.status(400).json({
                    message : "Email already exists."
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            connection.query(
                `INSERT INTO users(name, email, password)
                VALUES (?, ?, ?)`,
                [name, email, hashedPassword],
                (err, result) => {
                    if(err) {
                        console.error(err);
                        return res.status(500).send("Internal Server Error");
                    }

                    res.status(201).json({
                        message: "User registered successfully!"
                    });
                }
            )
        }
    )
});

app.post("/login", (req, res) => {
    const { email, password } = req.body;
    
    connection.query(
        `SELECT * FROM users
        WHERE email = ?`,
        [email],
        async ( err, results) => {
            if(results.length === 0){
                return res.status(404).json({
                    message : "Invalid email or password."
                });
            }

            const isMatch = await bcrypt.compare(
                password,
                results[0].password
            );

            if(isMatch === false){
                return res.status(400).json({
                    message: "Invalid email or password."
                })
            }

            const token = jwt.sign(
                {
                    user_id: results[0].user_id
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "7d"
                }
            );

            res.json({
                message: "Login successful!",
                token
            });
        }
    )
})

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});