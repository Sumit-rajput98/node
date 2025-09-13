const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const {RateLimiterRedis} = require('rate-limiter-flexible')
const redis = require('ioredis');
const {rateLimit} = require('express-rate-limit');
const {RedisStore} = require('rate-limit-redis');
const app = express();
require('dotenv').config();
const routes = require('./routes/user-service');
const errorHandler = require('./middleware/errorHandler');

const PORT = process.env.PORT || 3001;



//connect to db
const connectDB = require('./config/db');
const logger = require('./utils/logger');

connectDB();
 
const redisClient = new redis(process.env.REDIS_URL);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    logger.info(`Recieved ${req.method} request to${req.url}`);
    logger.info('Request Body:', req.body);
    next();
});


const rateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'middleware',
    points: 10, // 10 requests
    duration: 1, // per second by IP
});

app.use((req, res, next) => {
    rateLimiter.consume(req.ip)
        .then(() => {
            next();
        })
        .catch(() => {
            logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
            res.status(429).json({message: 'Too Many Requests'});
        });
});

//Ip based rate limiting for sensitive routes
const sensitiveEndpointLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // limit each IP to 5 requests per windowMs
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    handler: (req, res) => {
        logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({message: 'Too Many Requests'});
    },
    store : new RedisStore({
        sendCommand: (...args) => redisClient.call(...args),
    }),
});

//apply rate limiting middleware to sensitive routes
app.use('/api/auth/register', sensitiveEndpointLimiter);

app.use('/api/auth', routes);

app.use(errorHandler);

app.listen(PORT, () => {
    logger.info(`User Service running on port ${PORT}`);

});

process.on('unhandledRejection', (reason , promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
