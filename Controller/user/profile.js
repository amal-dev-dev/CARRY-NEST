import profileService from "../../Service/user/profileService.js";
import Users from "../../Model/userModel.js";
import cloudinary from "../../Config/cloudinary.js";
import { HTTP_STATUS } from "../../Utils/constants.js";


// LOAD PROFILE
const loadProfile = async (req, res) => {

    try {

        const userId = req.session.user;

        if (!userId) {
            return res.redirect("/user/login");
        }

        const data = await profileService.getProfilePageData(userId);

        if (!data.user) {
            return res.redirect("/user/login");
        }

        return res.render("user/profile", {
            ...data
        });

    } catch (error) {

        console.log("LOAD PROFILE ERROR:", error);

        return res.redirect("/user/home");
    }
};


// LOAD EDIT PROFILE PAGE
const loadEditProfile = async (req, res) => {
    try {
        const userId = req.session.user;

        if (!userId) {
            return res.redirect("/user/login");
        }

        const user = await profileService.getEditProfilePageData(userId);

        if (!user) {
            return res.redirect("/user/login");
        }

        return res.render("user/edit-profile", {
            user,
            message: req.query.message || ""
        });

    } catch (error) {
        console.log("LOAD EDIT PROFILE ERROR:", error);
        return res.redirect("/user/profile");
    }
};

// UPDATE PROFILE
const updateProfile = async (req, res) => {
    try {
        const userId = req.session.user;

        if (!userId) {
            return res.redirect("/user/login");
        }

        const result = await profileService.updateProfile(
            userId,
            req.body,
            req.file,
            req.session.verifiedNewEmail
        );

        if (result.notFound) {
            return res.redirect("/user/login");
        }

        if (!result.success) {

            if (result.clearVerifiedEmail) {
                delete req.session.verifiedNewEmail;
            }

            return res.render("user/edit-profile", {
                user: result.user,
                message: result.message
            });
        }

        // CLEAR VERIFIED EMAIL AFTER SUCCESS
        delete req.session.verifiedNewEmail;

        return res.redirect("/user/profile");

    } catch (error) {
        console.error("UPDATE PROFILE ERROR:", error);

        return res.redirect("/user/profile");
    }
};

const loadEmailChangePage = async (req, res) => {
    try {
        const userId = req.session.user;

        if (!userId) {
            return res.redirect("/user/login");
        }

        const user = await profileService.getEditProfilePageData(userId);

        if (!user) {
            return res.redirect("/user/login");
        }

        return res.render("user/change-email", {
            user,
            message: req.query.message || ""
        });

    } catch (error) {
        console.log("LOAD EMAIL CHANGE PAGE ERROR:", error);
        return res.redirect("/user/profile");
    }
};

const sendEmailOTP = async (req, res) => {
    try {
        const userId = req.session.user;

        if (!userId) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: "Please login first"
            });
        }

        const { newEmail, currentPassword } = req.body;

        const result = await profileService.sendEmailOTP(
            userId,
            newEmail,
            currentPassword
        );

        return res.status(result.status ||  HTTP_STATUS.OK).json(result);

    } catch (error) {
        console.error("SEND EMAIL OTP ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Failed to send OTP"
        });
    }
};

const verifyEmailOTP = async (req, res) => {
    try {
        const userId = req.session.user;

        if (!userId) {
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: "Please login first"
            });
        }

        const { newEmail, otp } = req.body;

        const result = await profileService.verifyEmailOTP(
            userId,
            newEmail,
            otp
        );

        if (!result.success) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        // STORE VERIFIED EMAIL IN SESSION
        req.session.verifiedNewEmail = result.verifiedEmail;

        return res.json({
            success: true,
            message: result.message
        });

    } catch (error) {
        console.error("VERIFY EMAIL OTP ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Something went wrong"
        });
    }
};


// LOAD PRIVATE PROFILE IMAGE
const loadProfileImage = async (req, res) => {
    try {
        const userId = req.session.user;

        if (!userId) {
            return res.sendStatus(HTTP_STATUS.UNAUTHORIZED);
        }

        let user = await Users.findById(userId).select(
            "profileImage profileImageFormat"
        );

        if (!user || !user.profileImage) {
            return res.sendStatus(HTTP_STATUS.NOT_FOUND);
        }

        // MIGRATE OLD PUBLIC IMAGE IF NECESSARY
        if (user.profileImage.startsWith("https://")) {

            const migrationResult =
                await profileService.migrateLegacyProfileImage(userId);

            if (!migrationResult.success) {
                console.error("PROFILE IMAGE MIGRATION FAILED:", migrationResult.message);
                return res.sendStatus(HTTP_STATUS.INTERNAL_SERVER_ERROR);
            }

            // FETCH UPDATED USER DATA
            user = await Users.findById(userId).select(
                "profileImage profileImageFormat"
            );
        }

        const imageUrl = cloudinary.url(user.profileImage, {
            resource_type: "image",
            type: "authenticated",
            secure: true,
            sign_url: true,
            format: user.profileImageFormat
        });

        const response = await fetch(imageUrl);

        if (!response.ok) {
            const errorDetails = await response.text();

            console.error("CLOUDINARY IMAGE ERROR:", {
                status: response.status,
                details: errorDetails
            });

            return res.sendStatus(HTTP_STATUS.NOT_FOUND);
        }

        const imageBuffer = Buffer.from(
            await response.arrayBuffer()
        );

        res.set({
            "Content-Type": response.headers.get("content-type") || "image/jpeg",
            "Cache-Control": "private, no-store"
        });

        return res.send(imageBuffer);

    } catch (error) {
        console.error("LOAD PROFILE IMAGE ERROR:", error);
        return res.sendStatus(HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
};


export default {
    loadProfile,
    loadEditProfile,   
    updateProfile,
    loadEmailChangePage,
    sendEmailOTP,
    verifyEmailOTP,
    loadProfileImage
};