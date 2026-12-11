
import Wallet from "../../Model/walletModel.js";
import User from "../../Model/userModel.js";
import razorpay from "../../Config/razorpay.js";
import crypto from "crypto";
import { HTTP_STATUS } from "../../Utils/constants.js";

const MINIMUM_AMOUNT = 10;

// 1. Get wallet page data
const getWalletPageData = async (userId, page = 1) => {
    const [user, wallet] = await Promise.all([
        User.findById(userId),
        Wallet.findOne({ userId })
    ]);

    if (!user) {
        return { success: false, notFound: true };
    }

    const limit = 10;

    // Get all transactions and sort newest first
    const allTransactions = wallet?.transactions
        ? [...wallet.transactions].sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        )
        : [];

    const totalTransactions = allTransactions.length;
    const totalPages = Math.max(1, Math.ceil(totalTransactions / limit));

    // Keep the requested page within valid limits
    const currentPage = Math.min(
        Math.max(1, Number(page) || 1),
        totalPages
    );

    const startIndex = (currentPage - 1) * limit;

    const transactions = allTransactions.slice(
        startIndex,
        startIndex + limit
    );

    return {
        success: true,
        user,
        wallet,
        transactions,
        pagination: {
            currentPage,
            totalPages,
            totalTransactions,
            hasPreviousPage: currentPage > 1,
            hasNextPage: currentPage < totalPages
        }
    };
};


// 2. Create Razorpay wallet payment order

const createWalletPayment = async (userId, amount) => {
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Please enter a valid amount"
        };
    }

    if (numericAmount < MINIMUM_AMOUNT) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Minimum amount is ₹10"
        };
    }

    const amountInPaise = Math.round(numericAmount * 100);

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Invalid payment amount"
        };
    }

    const options = {
        amount: amountInPaise,
        currency: "INR",
        receipt: "WALLET_" + Date.now(),
        notes: {
            userId: String(userId),
            purpose: "wallet_topup"
        }
    };

    const order = await razorpay.orders.create(options);

    // Ensure wallet exists
    const wallet = await Wallet.findOneAndUpdate(
        { userId },
        {
            $setOnInsert: {
                userId,
                balance: 0,
                transactions: []
            }
        },
        {
            upsert: true,
            new: true
        }
    );

    // Record pending top-up transaction
    wallet.transactions.push({
        type: "credit",
        amount: numericAmount,
        description: "Wallet top-up",
        razorpayOrderId: order.id,
        status: "pending"
    });

    await wallet.save();

    return {
        success: true,
        order
    };
};


// 3. Verify Razorpay payment and credit wallet

const verifyWalletPayment = async (userId, paymentData) => {
    const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
    } = paymentData;

    if (
        !razorpay_order_id ||
        !razorpay_payment_id ||
        !razorpay_signature
    ) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Payment details are incomplete"
        };
    }

    if (!/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Payment verification failed"
        };
    }

    const generatedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

    const generatedBuffer = Buffer.from(generatedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
        generatedBuffer.length !== receivedBuffer.length ||
        !crypto.timingSafeEqual(generatedBuffer, receivedBuffer)
    ) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Payment verification failed"
        };
    }

    const razorpayOrder = await razorpay.orders.fetch(
        razorpay_order_id
    );

    if (
        razorpayOrder.notes?.userId !== String(userId) ||
        razorpayOrder.notes?.purpose !== "wallet_topup"
    ) {
        return {
            success: false,
            status: HTTP_STATUS.FORBIDDEN,
            message: "Invalid wallet payment order"
        };
    }

    const payment = await razorpay.payments.fetch(
        razorpay_payment_id
    );

    if (
        payment.order_id !== razorpay_order_id ||
        payment.status !== "captured" ||
        payment.amount !== razorpayOrder.amount ||
        payment.currency !== "INR"
    ) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Payment has not been successfully captured"
        };
    }

    const amount = razorpayOrder.amount / 100;

    if (!Number.isFinite(amount) || amount <= 0) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Invalid payment amount"
        };
    }

    // Credit wallet and update the existing pending transaction.
    // Both operations happen atomically in one document update.
    const wallet = await Wallet.findOneAndUpdate(
        {
            userId,
            transactions: {
                $elemMatch: {
                    razorpayOrderId: razorpay_order_id,
                    status: "pending"
                }
            },
            "transactions.razorpayPaymentId": {
                $ne: razorpay_payment_id
            }
        },
        {
            $inc: {
                balance: amount
            },
            $set: {
                "transactions.$.status": "completed",
                "transactions.$.razorpayPaymentId": razorpay_payment_id,
                "transactions.$.failureReason": ""
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );

    if (!wallet) {
        return {
            success: false,
            status: HTTP_STATUS.CONFLICT,
            message: "Payment already processed or transaction not found"
        };
    }

    return {
        success: true,
        balance: wallet.balance
    };
};

const failedWalletPayment = async (userId, paymentData) => {
    const {
        razorpay_order_id,
        reason
    } = paymentData;

    if (!razorpay_order_id) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Payment order ID is required"
        };
    }

    // Confirm that this Razorpay order belongs to this user
    const razorpayOrder = await razorpay.orders.fetch(
        razorpay_order_id
    );

    if (
        razorpayOrder.notes?.userId !== String(userId) ||
        razorpayOrder.notes?.purpose !== "wallet_topup"
    ) {
        return {
            success: false,
            status: HTTP_STATUS.FORBIDDEN,
            message: "Invalid wallet payment order"
        };
    }

    const wallet = await Wallet.findOneAndUpdate(
        {
            userId,
            transactions: {
                $elemMatch: {
                    razorpayOrderId: razorpay_order_id,
                    status: "pending"
                }
            }
        },
        {
            $set: {
                "transactions.$.status": "failed",
                "transactions.$.failureReason":
                    String(reason || "Payment failed").slice(0, 250)
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );

    if (!wallet) {
        return {
            success: false,
            status: HTTP_STATUS.NOT_FOUND,
            message: "Pending payment transaction not found"
        };
    }

    return {
        success: true
    };
};


const retryWalletPayment = async (userId, transactionId) => {

    const wallet = await Wallet.findOne({
        userId,
        "transactions._id": transactionId
    });

    if (!wallet) {
        return {
            success: false,
            status: HTTP_STATUS.NOT_FOUND,
            message: "Transaction not found"
        };
    }

    const transaction = wallet.transactions.id(transactionId);

    if (
        !transaction ||
        transaction.type !== "credit" ||
        transaction.status !== "failed"
    ) {
        return {
            success: false,
            status: HTTP_STATUS.BAD_REQUEST,
            message: "Only failed top-ups can be retried"
        };
    }

    const amountInPaise = Math.round(transaction.amount * 100);

    const options = {
        amount: amountInPaise,
        currency: "INR",
        receipt: "WALLET_RETRY_" + Date.now(),
        notes: {
            userId: String(userId),
            purpose: "wallet_topup",
            retryOf: String(transaction._id)
        }
    };

    const order = await razorpay.orders.create(options);

    wallet.transactions.push({
        type: "credit",
        amount: transaction.amount,
        description: "Wallet top-up retry",
        razorpayOrderId: order.id,
        status: "pending",
        retryOf: transaction._id
    });

    await wallet.save();

    return {
        success: true,
        order
    };
};



export default {
    getWalletPageData,
    createWalletPayment,
    verifyWalletPayment,
    failedWalletPayment,
    retryWalletPayment
};
