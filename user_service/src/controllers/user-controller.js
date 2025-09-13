const logger = require('../utils/logger');
const {validateRegistration, validateLogin} = require('../utils/validation');
const User = require('../models/User');
const generateTokens = require('../utils/generateToken');

const registerUser = async(req , res)=>{
    logger.info("Register user controller");
    try{
        const {error} = validateRegistration(req.body);
        if(error){
            logger.warn("Validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }
        // Registration logic here
        const {email, password, username} = req.body;

        let user = await User.findOne({$or:[{email}, {username}]});
        if(user){
            logger.warn("User already exists");
             return res.status(400).json({
                success: false,
                message: "User already exists"
            });
        }

        user = new User({email, password, username});
        await user.save();
        logger.info("User registered successfully", user._id);

        const {accessToken , refreshToken} = await generateTokens(user);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            accessToken,
            refreshToken
        });
    }
    catch(err){
        logger.error("Error in register user controller", err);
        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
         
    }
};


const loginUser = async(req , res)=>{
    logger.info("Login user controller");
    try{
        const {error} = validateLogin(req.body);
        if(error){
            logger.warn("Validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }
        // Registration logic here
        const {email, password} = req.body;

        let user = await User.findOne({email});
        if(!user){
            logger.warn("Invalid credentials");
             return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }
        const isMatch = await user.comparePassword(password);
        if(!isMatch){
            logger.warn("Invalid credentials");
             return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }
        logger.info("User logged in successfully", user._id);
        const {accessToken , refreshToken} = await generateTokens(user);
        res.status(200).json({
            success: true,
            message: "User logged in successfully",
            accessToken,
            refreshToken,
            userId: user._id
        });
    }
    catch(err){
        logger.error("Error in login user controller", err);
        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
         
    }
};

module.exports = {registerUser , loginUser};