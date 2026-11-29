const { db } = require('./firebase');

const userProfileRef = (uid) => db.collection('users').doc(uid);

const saveUserProfile = async (uid, profile) => {
    const data = {
        ...profile,
        uid,
        updatedAt: new Date(),
    };
    await userProfileRef(uid).set(data, { merge: true });
    return data;
};

const getUserProfile = async (uid) => {
    const snapshot = await userProfileRef(uid).get();
    return snapshot.exists ? { uid: snapshot.id, ...snapshot.data() } : null;
};

module.exports = { getUserProfile, saveUserProfile };
