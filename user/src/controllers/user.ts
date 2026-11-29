import { generateToken } from "../config/generateToken.js";
import { publishToQueue } from "../config/rabbitmq.js";
import TryCatch from "../config/TryCatch.js";
import { redisClient } from "../index.js";
import type { AuthenticatedRequest } from "../middleware/isAuth.js";
import { User} from "../model/User.js";


export const loginUser = TryCatch(async (req, res) => {
    const { email } = req.body;

    const rateLimitKey = `otp:ratelimit:${email}`; // redis mai email ke basis par key search karta hai agar key exist karti hai to  response deta hai nahi to otp generate karta ahi 
    const rateLimit = await redisClient.get(rateLimitKey);
    if(rateLimit) {
        res.status(429).json({
            message: "Too many requests. Please wait before requesting new otp"
        })
        return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit ka random otp generate karta hai
    const otpKey = `otp:${email}`; // redis mai email ke basis par key search karta hai agar key exist karti hai to  response deta hai nahi to otp generate karta ahi
    await redisClient.set(otpKey, otp, { EX: 300 });

    await redisClient.set(rateLimitKey, "true", { EX: 60 }); // 60 sec ke liye rate limit key set karta hai

    const message = {
        to: email,
        subject: "Your otp code",
        body: `Your OTP is ${otp}. It is valid for 5 minutes`,
    };

    await publishToQueue("send-otp", message)

    res.status(200).json({
        message: "OTP send to your mail"
    })

});

export const verifyUser = TryCatch(async (req, res) => {
    const { email, otp: enteredOtp } = req.body;

    if(!email || !enteredOtp) {
        res.status(400).json({
            message: "Email and otp are required"
        })
        return;
    }

    const otpKey = `otp:${email}`;
    const storedOtp = await redisClient.get(otpKey);

    if(!storedOtp || storedOtp !== enteredOtp) {
        res.status(400).json({
            message: "Invalid or expired otp"
        })
        return;
    }

    await redisClient.del(otpKey);

    let user = await User.findOne({ email });

    if(!user) {
        const name = email.slice(0,8);
        user = await User.create({ name, email });
    }

    const token = generateToken(user); // user ke id ke basis par jwt token generate karta hai
    res.status(200).json({
        message: "User verified successfully",
        user,
        token,
    });
    
})

export const myProfile = TryCatch(async (req: AuthenticatedRequest, res) => {
    const user = req.user;
    if(!user) {
        res.status(401).json({
            message: "Unauthorized"
        })
        return;
    }
    res.json(user);
})

export const updateName = TryCatch(async (req: AuthenticatedRequest, res) => {
    const user = await User.findById(req.user?._id);

    if(!user) {
        res.status(404).json({
            message: "Please login",
        });
        return;
    }

    user.name = req.body.name;

    await user.save();

    const token = generateToken(user)

    res.json({
        message: "User Updated",
        user,
        token,
    });
});


export const getAllUsers = TryCatch(async (req: AuthenticatedRequest, res) => {
    const users = await User.find();

    res.json(users);
});

export const getAUser = TryCatch(async (req, res) => {
    const user = await User.findById(req.params.id);
    res.json(user);
})