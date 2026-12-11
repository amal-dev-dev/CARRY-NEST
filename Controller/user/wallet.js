import walletService from "../../Service/user/walletService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";

// 1. LOAD WALLET PAGE
const loadWallet = async (req, res) => {
    try {
        const userId = req.session.user?._id || req.session.user;

        if (!userId) {
            return res.redirect("/user/login");
        }

        const page = Number.parseInt(req.query.page, 10) || 1;

        const result = await walletService.getWalletPageData(userId, page);

        if (!result.success) {
            return res.redirect("/user/login");
        }

        // AJAX pagination request
        if (req.xhr) {
            return res.render("user/partials/wallet-transactions", {
                transactions: result.transactions,
                allTransactions: result.wallet?.transactions || [],
                pagination: result.pagination
            });
        }

        // Initial wallet page load
        return res.render("user/wallet", {
            user: result.user,
            wallet: result.wallet,
            transactions: result.transactions,
            allTransactions: result.wallet?.transactions || [],
            pagination: result.pagination,
            razorpayKeyId: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error("LOAD WALLET ERROR:", error);
        return res.redirect("/pageNotFound");
    }
};


// 2. CREATE WALLET PAYMENT
const createWalletPayment = async (req, res) => {
    try {
        const userId = req.session.user?._id || req.session.user;

        if (!userId) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: "Please login"
            });
        }

        const result = await walletService.createWalletPayment(
            userId,
            req.body.amount
        );

        if (!result.success) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        return res.status(HTTP_STATUS.OK).json({
            success: true,
            order: result.order
        });

    } catch (error) {
        console.error("CREATE WALLET PAYMENT ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to create payment"
        });
    }
};

// 3. VERIFY WALLET PAYMENT
const verifyWalletPayment = async (req, res) => {
    try {
        const userId = req.session.user?._id || req.session.user;

        if (!userId) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: "Please login"
            });
        }

        const result = await walletService.verifyWalletPayment(
            userId,
            req.body
        );

        if (!result.success) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        return res.status(HTTP_STATUS.OK).json({
            success: true,
            message: "Money added to wallet successfully",
            balance: result.balance
        });

    } catch (error) {
        console.error("VERIFY WALLET PAYMENT ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to verify payment"
        });
    }
};

const failedWalletPayment = async (req, res) => {
    try {
        const userId = req.session.user?._id || req.session.user;

        if (!userId) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: "Please login"
            });
        }

        const result = await walletService.failedWalletPayment(
            userId,
            req.body
        );

        if (!result.success) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        return res.status(HTTP_STATUS.OK).json({
            success: true,
            message: "Failed payment recorded"
        });

    } catch (error) {
        console.error("FAILED WALLET PAYMENT ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to record failed payment"
        });
    }
};

const retryWalletPayment = async (req, res) => {
    try {
        const userId = req.session.user;
        const { transactionId } = req.body;

        const result = await walletService.retryWalletPayment(
            userId,
            transactionId
        );

        if (!result.success) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        return res.status(HTTP_STATUS.OK).json({
            success: true,
            order: result.order
        });

    } catch (error) {
        console.error("Retry wallet payment error:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to retry wallet payment"
        });
    }
};

export default {
    loadWallet,
    createWalletPayment,
    verifyWalletPayment,
    failedWalletPayment,
    retryWalletPayment
};
