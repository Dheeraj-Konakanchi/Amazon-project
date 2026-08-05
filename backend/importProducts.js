const connection = require('./database');
const products = require('./productsData');

const product = products[0];

for(const product of products){
    connection.query(
        `INSERT INTO products
        (id, name, image, price_cents, rating_stars, rating_count, type, size_chart_link)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            product.id,
            product.name,
            product.image,
            product.priceCents,
            product.rating.stars,
            product.rating.count,
            product.type || null,
            product.sizeChartLink || null
        ],
        (err) => {
            if (err) {
            console.log(err);
            return;
            }

            console.log(`Inserted: ${product.name}`);
        }
    );
}