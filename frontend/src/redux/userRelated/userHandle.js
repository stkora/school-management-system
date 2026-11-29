import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import apiClient from '../../config/apiClient';
import { auth } from '../../config/firebase';
import {
    authRequest,
    stuffAdded,
    authSuccess,
    authFailed,
    authError,
    authLogout,
    doneSuccess,
    getDeleteSuccess,
    getRequest,
    getFailed,
    getError,
} from './userSlice';

const firebaseAuthErrorMessage = (error) => {
    const messages = {
        'auth/invalid-credential': 'Email or password is incorrect, or this account is not registered in the configured Firebase project.',
        'auth/user-not-found': 'No Firebase account exists for this email.',
        'auth/wrong-password': 'The password is incorrect.',
        'auth/user-disabled': 'This Firebase account has been disabled.',
        'auth/too-many-requests': 'Too many sign-in attempts. Wait a while and try again.',
        'auth/operation-not-allowed': 'Email/password sign-in is disabled. Enable it in Firebase Authentication settings.',
        'auth/network-request-failed': 'Could not reach Firebase Authentication. Check your internet connection and Firebase project settings.',
    };
    return messages[error.code] || error.message || 'Firebase authentication failed.';
};

const apiErrorMessage = (error) => {
    if (error.response) {
        return error.response.data?.message || `School API returned HTTP ${error.response.status}.`;
    }
    return `Could not connect to the school API (${apiClient.defaults.baseURL || 'same origin'}). Start the backend and check REACT_APP_BASE_URL.`;
};

export const loginUser = (fields, role) => async (dispatch) => {
    dispatch(authRequest());

    try {
        await signInWithEmailAndPassword(auth, fields.email.trim(), fields.password);
    } catch (error) {
        dispatch(authFailed(firebaseAuthErrorMessage(error)));
        return;
    }

    let result;
    try {
        result = await apiClient.get('/Auth/Profile');
    } catch (error) {
        await signOut(auth);
        dispatch(authFailed(apiErrorMessage(error)));
        return;
    }

    try {
        if (result.data.role === role) {
            dispatch(authSuccess(result.data));
        } else {
            await signOut(auth);
            dispatch(authFailed('These credentials do not belong to the selected role.'));
        }
    } catch (error) {
        await signOut(auth);
        dispatch(authFailed(error.message || 'Unable to complete role sign-in.'));
    }
};

export const registerUser = (fields, role) => async (dispatch) => {
    dispatch(authRequest());

    let authenticated = false;
    let registrationRequestStarted = false;
    try {
        try {
            await createUserWithEmailAndPassword(auth, fields.email.trim(), fields.password);
        } catch (error) {
            if (error.code !== 'auth/email-already-in-use') {
                throw error;
            }
            await signInWithEmailAndPassword(auth, fields.email.trim(), fields.password);
        }
        authenticated = true;
        const profileFields = { ...fields };
        delete profileFields.password;
        registrationRequestStarted = true;
        const result = await apiClient.post(`/${role}Reg`, profileFields);
        dispatch(authSuccess(result.data));
    } catch (error) {
        if (authenticated) {
            await signOut(auth);
        }
        dispatch(authFailed(registrationRequestStarted
            ? apiErrorMessage(error)
            : firebaseAuthErrorMessage(error)));
    }
};

export const logoutUser = () => async (dispatch) => {
    await signOut(auth);
    dispatch(authLogout());
};

export const getUserDetails = (id, address) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await apiClient.get(`/${address}/${id}`);
        if (result.data) {
            dispatch(doneSuccess(result.data));
        }
    } catch (error) {
        dispatch(getError(error));
    }
}

// export const deleteUser = (id, address) => async (dispatch) => {
//     dispatch(getRequest());

//     try {
//         const result = await axios.delete(`${API_BASE_URL}/${address}/${id}`);
//         if (result.data.message) {
//             dispatch(getFailed(result.data.message));
//         } else {
//             dispatch(getDeleteSuccess());
//         }
//     } catch (error) {
//         dispatch(getError(error));
//     }
// }


export const deleteUser = (id, address) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await apiClient.delete(`/${address}/${id}`);
        if (result.data.message) {
            dispatch(getFailed(result.data.message));
            return null;
        }
        dispatch(getDeleteSuccess());
        return result.data;
    } catch (error) {
        dispatch(getError(error));
        return null;
    }
}

export const updateUser = (fields, id, address) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await apiClient.put(`/${address}/${id}`, fields);
        if (result.data.schoolName) {
            dispatch(authSuccess(result.data));
        }
        else {
            dispatch(doneSuccess(result.data));
        }
    } catch (error) {
        dispatch(getError(error));
    }
}

export const addStuff = (fields, address) => async (dispatch) => {
    dispatch(authRequest());

    try {
        const result = await apiClient.post(`/${address}Create`, fields);

        if (result.data.message) {
            dispatch(authFailed(result.data.message));
        } else {
            dispatch(stuffAdded(result.data));
        }
    } catch (error) {
        dispatch(authError(error));
    }
};