var db=require('../config/connection')
var collection=require("../config/collection");
var Objectid  = require('mongodb').ObjectId
const {ObjectId}=require('mongodb');
const { response } = require('../app');

const withStockStatus = (products) => products.map((product) => ({
    ...product,
    stockLabel: product.Stock === undefined
        ? 'Not listed'
        : product.Stock > 0
            ? `${product.Stock} in stock`
            : 'Out of stock',
    stockClass: product.Stock === undefined
        ? 'not-listed'
        : product.Stock === 0
            ? 'out-of-stock'
            : 'in-stock'
}));

const normalizeVideoUrl = (value) => {
    const videoUrl = typeof value === 'string' ? value.trim() : '';
    if (!videoUrl) {
        return '';
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(videoUrl);
    } catch (err) {
        throw new Error('Video URL must be a valid HTTP or HTTPS URL');
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Video URL must be a valid HTTP or HTTPS URL');
    }

    return videoUrl;
};

module.exports={
    addProduct: async (product) => {
        const price = Number(product.Price);
        const stock = Number(product.Stock);
        if (!product.Name || !product.Name.trim()) {
            throw new Error('Product name is required');
        }
        if (!Number.isInteger(price) || price < 0) {
            throw new Error('Price must be a non-negative whole number');
        }
        if (!Number.isInteger(stock) || stock < 0) {
            throw new Error('Stock must be a non-negative whole number');
        }

        const result = await db.get()
            .collection(collection.PRODUCT_COLLECTION)
            .insertOne({
                ...product,
                Price: price,
                Stock: stock,
                Features: typeof product.Features === 'string' ? product.Features.trim() : '',
                VideoUrl: normalizeVideoUrl(product.VideoUrl)
            });
        return result.insertedId;
    },
    getAllProducts: async () => {
  const database = await db.get();
  const products = await database
    .collection(collection.PRODUCT_COLLECTION)
    .find()
    .toArray();
  return withStockStatus(products);
},
    

    deleteProduct:(proId)=>{
        return new Promise((resolve,reject)=>{
            console.log(proId);
           
            db.get().collection(collection.PRODUCT_COLLECTION).deleteOne({ _id: new Objectid(proId) }).then((response)=>{
                resolve(response)
            })
        })
    },
    getProductsDetails: async (proId) => {
        const product = await db.get()
            .collection(collection.PRODUCT_COLLECTION)
            .findOne({ _id: new Objectid(proId) });
        if (product && product.Stock === undefined) {
            product.Stock = 0;
        }
        return product;
    }, 
    updateProduct: async (proId, proDetails) => {
        const price = Number(proDetails.Price);
        const stock = Number(proDetails.Stock);
        if (!proDetails.Name || !proDetails.Name.trim()) {
            throw new Error('Product name is required');
        }
        if (!Number.isInteger(price) || price < 0) {
            throw new Error('Price must be a non-negative whole number');
        }
        if (!Number.isInteger(stock) || stock < 0) {
            throw new Error('Stock must be a non-negative whole number');
        }

        return db.get().collection(collection.PRODUCT_COLLECTION).updateOne(
            { _id: new Objectid(proId) },
            { $set: {
                Name: proDetails.Name,
                Description: proDetails.Description,
                Price: price,
                Category: proDetails.Category,
                brand: proDetails.brand,
                Stock: stock,
                Features: typeof proDetails.Features === 'string' ? proDetails.Features.trim() : '',
                VideoUrl: normalizeVideoUrl(proDetails.VideoUrl)
            } }
        );
    },
      getFilteredProducts: (filter) => {
        return new Promise(async (resolve, reject) => {
            try {
                let query = {};
                
                // 1. Filter by Brand
                if (filter.brand) {
                    query.brand = filter.brand;
                }

                // 2. Filter by Price Range
                if (filter.price) {
                    let range = filter.price.split('-');
                    let min = parseInt(range[0]);
                    let max = parseInt(range[1]);
                    
                    query.Price = { $gte: min };
                    if (max) query.Price.$lte = max;
                }

                // 3. Setup Sorting
                let sortOption = {};
                if (filter.sort === 'asc') sortOption.Price = 1;
                else if (filter.sort === 'desc') sortOption.Price = -1;

                let products = await db.get()
                    .collection(collection.PRODUCT_COLLECTION)
                    .find(query)
                    .sort(sortOption)
                    .toArray();

                resolve(withStockStatus(products));
            } catch (err) {
                reject(err);
            }
        });
    },

    getAllBrands: () => {
        return new Promise(async (resolve, reject) => {
            try {
                let brands = await db.get()
                    .collection(collection.PRODUCT_COLLECTION)
                    .distinct("brand");
                let uniqueBrands=[...new Set(brands.map(brand => brand.trim()))];
                resolve(uniqueBrands);
            } catch (err) {
                resolve([]);
            }
        });
    }

}
