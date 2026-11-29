const { auth, db } = require('./firebase');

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

const deleteManagedUser = async (uid) => {
    if (!uid) {
        return;
    }

    try {
        await auth.deleteUser(uid);
    } catch (error) {
        if (error.code !== 'auth/user-not-found') {
            throw error;
        }
    }
    await userProfileRef(uid).delete();
};

module.exports = { deleteManagedUser, getUserProfile, saveUserProfile };
