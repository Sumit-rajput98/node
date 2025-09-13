require('dotenv').config();
const mongoose = require('mongoose');
const logger = require('../utils/logger');


const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGGODB_URI);
        logger.info('MongoDB connected');
    } catch (err) {
        logger.error('MongoDB connection error:', err);
        process.exit(1);
    }
};  

module.exports = connectDB;