import User from "../Model/userModel.js";
import { HTTP_STATUS } from "../Utils/constants.js";

export const requireAuth = async (req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    try {
        if (!req.session.user) {
            return res.redirect('/user/login');
        }

        const user = await User.findById(req.session.user);

        if (!user || user.isBlocked) {
            return req.session.destroy(() => {
                res.clearCookie('user.sid', { path: '/' });
                return res.redirect('/user/login');
            });
        }

        next();
    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send('Something went wrong. Please try again.');
    }
};

export const isLoggedIn = (req, res, next) => {
    if (req.session.user) {
        return res.redirect('/user/home');
    }

    next();
};
