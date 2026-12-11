import express from 'express';
const router = express.Router();
import userAuth from '../../Controller/user/auth.js';
import profileController from '../../Controller/user/profile.js';
import addressController from '../../Controller/user/address.js';
import changePasswordController from '../../Controller/user/change-password.js';
import { requireAuth, isLoggedIn } from '../../Middleware/userAuth.js';
import upload from '../../Middleware/multer.js';
import productController from '../../Controller/user/products.js';
import * as cartController from '../../Controller/user/cart.js';
import wishlistController from '../../Controller/user/wishlist.js';
import checkoutController from '../../Controller/user/checkout.js';
import orderController from '../../Controller/user/order.js';
import invoiceController from "../../Controller/user/invoiceController.js";
import paymentController from "../../Controller/user/payment.js";
import walletController from "../../Controller/user/wallet.js";
import referralController from "../../Controller/user/referral.js";
import reviewController from "../../Controller/user/review.js";
import { loadContact, loadAbout } from "../../Controller/user/contact.js";
import multer from 'multer';


router.get('/login', isLoggedIn, userAuth.loadLogin);
router.post('/login', userAuth.login);
router.post('/logout', userAuth.logout);

router.get('/signup', isLoggedIn, userAuth.loadSignup);
router.post('/signup', userAuth.signup);

// TERMS AND PRIVACY POLICY
router.get("/terms", userAuth.loadTerms);
router.get("/privacy-policy", userAuth.loadPrivacyPolicy);
router.get("/return-policy", userAuth.loadReturnPolicy);

router.get('/home', userAuth.loadHome);

router.get('/signup-otp', userAuth.loadVerifyOTP);
router.post('/signup/otp', userAuth.verifyOTP);
router.post('/resend-otp', userAuth.resendOTP);

router.get('/forgot-password', userAuth.loadForgotPassword);
router.post('/forgot-password', userAuth.forgotPassword);
router.get('/forgot-otp', userAuth.forgot_loadVerifyOTP);
router.post('/forgot-otp', userAuth.forgot_verifyOTP);
router.get('/reset-password', userAuth.loadResetPassword);
router.post('/reset-password', userAuth.resetPassword);
router.post('/forgot/resend-otp', userAuth.forgot_resendOTP);

// PROFILE
router.get('/profile', requireAuth, profileController.loadProfile);

//EDIT PROFILE
router.get('/profile/edit', requireAuth, profileController.loadEditProfile);
router.post('/profile/edit', requireAuth, (req, res, next) => {

        upload.single('profileImage')(req, res, (err) => {

            if (err) {
                let message = "Unable to upload profile image";

                if (err instanceof multer.MulterError) {

                    if (err.code === "LIMIT_FILE_SIZE") {
                        message = "Profile image must not exceed 2 MB";
                    }

                } else if (err.message?.includes("not allowed")) {
                    message = "Only JPG, JPEG, PNG and WEBP images are allowed";
                }

                return res.redirect(
                    `/user/profile/edit?message=${encodeURIComponent(message)}`
                );
            }

            next();
        });
    },
    profileController.updateProfile
);

router.get("/profile/image", requireAuth, profileController.loadProfileImage);

// EMAIL UPDATE OTP
router.get("/change-email", profileController.loadEmailChangePage);
router.post("/send-email-otp", profileController.sendEmailOTP);
router.post("/verify-email-otp", profileController.verifyEmailOTP);

// ADDRESS PAGE
router.get("/address", requireAuth, addressController.loadAddress);

// ADD ADDRESS
router.get("/address/add", requireAuth, addressController.loadAddAddress);
router.post("/address/add", requireAuth, addressController.addAddress);

// EDIT ADDRESS
router.get("/address/edit/:id", requireAuth, addressController.loadEditAddress);
router.patch("/address/edit/:id", requireAuth, addressController.updateAddress);

// DELETE ADDRESS
router.get("/address/delete/:id", requireAuth, addressController.deleteAddress);
router.delete("/address/delete/:id", requireAuth, addressController.deleteAddress);

// CAHNGE PASSWORD
router.get("/change-password", requireAuth, changePasswordController.loadChangePassword);
router.patch("/change-password", requireAuth, changePasswordController.changePassword);

//PRODUCT PAGE
router.get('/products', productController.loadProducts);

// PRODUCT DETAILS
router.get("/product-details/:id", requireAuth, productController.loadProductDetails);

//CART
router.post("/add-to-cart", requireAuth, cartController.addToCart);
router.get("/cart", requireAuth, cartController.loadCart);
router.patch("/cart/increase/:variantId", requireAuth, cartController.increaseQuantity);
router.patch("/cart/decrease/:variantId",requireAuth, cartController.decreaseQuantity);
router.patch("/cart/remove/:variantId",requireAuth, cartController.removeCartItem);

//WISHLIST
router.get('/wishlist', requireAuth, wishlistController.loadWishlist);
router.post('/wishlist/toggle/:id',requireAuth, wishlistController.toggleWishlist);
router.patch("/wishlist/remove/:id", requireAuth, wishlistController.removeWishlist);
router.post( "/wishlist/move-all", requireAuth, wishlistController.moveAllToCart);

//CHECKOUT
router.get('/checkout', requireAuth, checkoutController.loadCheckout);

router.post("/placeOrder", requireAuth, checkoutController.orderPlaced);

//payment
router.post("/create-razorpay-order", requireAuth, paymentController.createRazorpayOrder);
router.post("/verify-razorpay-payment", requireAuth, paymentController.verifyRazorpayPayment);
router.post("/create-partial-wallet-payment", requireAuth, paymentController.createPartialWalletPayment);
router.post("/verify-partial-wallet-payment", requireAuth, paymentController.verifyPartialWalletPayment);
router.post("/fail-partial-wallet-payment", requireAuth, paymentController.failPartialWalletPayment);
router.get("/payment-failed", requireAuth, paymentController.loadPaymentFailed);
router.post("/create-failed-payment-order", requireAuth, paymentController.createFailedPaymentOrder);
router.post("/retry-payment/:orderId", requireAuth, paymentController.retryPayment);
router.post( "/retry-payment/:orderId/create-order", requireAuth, paymentController.createRetryPaymentOrder);
router.post("/verify-retry-payment", requireAuth, paymentController.verifyRetryPayment);

//ORDER
router.get('/orders', requireAuth, orderController.loadOrder);
router.get('/order-details/:id',requireAuth, orderController.loadOrderDetails);


router.get("/order-success/:orderId", requireAuth, orderController.loadOrderSuccess);

router.post("/orders/:orderId/cancel", requireAuth, orderController.cancelOrder);
router.post("/orders/:orderId/products/:productId/cancel", requireAuth, orderController.cancelSingleProduct);

router.post("/orders/:orderId/return", requireAuth, orderController.returnOrder);
router.post("/orders/:orderId/products/:productId/return", requireAuth, orderController.returnSingleProduct);

router.get("/orders/:orderId/invoice", requireAuth, invoiceController.downloadInvoice);

// COUPON
router.post("/apply-coupon", requireAuth, checkoutController.applyCoupon);
router.post("/remove-coupon", requireAuth, checkoutController.removeCoupon);

//WALLET
router.get("/wallet", requireAuth, walletController.loadWallet);
router.post("/create-wallet-payment", requireAuth, walletController.createWalletPayment);
router.post("/verify-wallet-payment", requireAuth, walletController.verifyWalletPayment);
router.post("/failed-wallet-payment", requireAuth, walletController.failedWalletPayment);
router.post("/retry-wallet-payment", requireAuth, walletController.retryWalletPayment);

//REFERRAL
router.get("/referral", requireAuth, referralController.loadReferral);

//REVIEW
router.get("/product/:productId/reviews", reviewController.loadReviews);
router.post("/product/:productId/reviews", requireAuth, reviewController.addReview);
router.post("/reviews/:reviewId/edit", requireAuth, reviewController.editReview);
router.get("/write-review/:orderId/:productId", requireAuth, reviewController.loadReviewForm);
router.get("/reviews/:reviewId/edit", requireAuth, reviewController.loadEditReview);
router.delete("/reviews/:reviewId", requireAuth, reviewController.deleteReview);

//CONTACT
router.get("/contact", loadContact);
//ABOUT
router.get("/about", loadAbout);



export default router;