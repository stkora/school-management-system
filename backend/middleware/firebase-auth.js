const { auth } = require('../services/firebase');
const { getUserProfile } = require('../services/user-profile');
const { db } = require('../services/firebase');

const verifyFirebaseToken = async (req, res, next) => {
    const authorization = req.headers.authorization || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) {
        return res.status(401).send({ message: 'Authentication is required' });
    }

    try {
        req.auth = await auth.verifyIdToken(token);
        return next();
    } catch (error) {
        return res.status(401).send({ message: 'Your session is invalid or expired' });
    }
};

const loadUserProfile = async (req, res, next) => {
    try {
        req.user = await getUserProfile(req.auth.uid);
        if (!req.user) {
            return res.status(403).send({ message: 'Your account has not been registered for a school role' });
        }
        return next();
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load account profile' });
    }
};

const requireRoles = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).send({ message: 'You do not have permission to perform this action' });
    }
    return next();
};

const requireSelfOrRoles = (parameter, ...roles) => (req, res, next) => {
    if (roles.includes(req.user.role) || req.user.recordId === req.params[parameter]) {
        return next();
    }
    return res.status(403).send({ message: 'You do not have permission to view this account' });
};

const requireOwnSchool = (parameter) => (req, res, next) => {
    if (req.user.schoolId === req.params[parameter]) {
        return next();
    }
    return res.status(403).send({ message: 'You do not have access to this school' });
};

const requireSchoolResource = (collection, parameter) => async (req, res, next) => {
    try {
        const snapshot = await db.collection(collection).doc(req.params[parameter]).get();
        if (!snapshot.exists) {
            return res.status(404).send({ message: 'Record not found' });
        }
        const record = snapshot.data();
        let schoolId = collection === 'admins' ? snapshot.id : record.school;
        if (!schoolId && record.sclassName) {
            const studentClass = await db.collection('classes').doc(record.sclassName).get();
            schoolId = studentClass.exists ? studentClass.data().school : null;
        }
        if (schoolId !== req.user.schoolId) {
            return res.status(403).send({ message: 'You do not have access to this school record' });
        }
        req.schoolResource = { _id: snapshot.id, ...record };
        return next();
    } catch (error) {
        return res.status(500).send({ message: 'Unable to verify school access' });
    }
};

module.exports = {
    loadUserProfile,
    requireOwnSchool,
    requireRoles,
    requireSchoolResource,
    requireSelfOrRoles,
    verifyFirebaseToken,
};
