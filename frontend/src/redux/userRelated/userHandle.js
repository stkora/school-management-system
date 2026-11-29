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
    getRequest,
    getFailed,
    getError,
} from './userSlice';

export const loginUser = (fields, role) => async (dispatch) => {
    dispatch(authRequest());

    try {
        await signInWithEmailAndPassword(auth, fields.email.trim(), fields.password);
        const result = await apiClient.get('/Auth/Profile');
        if (result.data.role === role) {
            dispatch(authSuccess(result.data));
        } else {
            await signOut(auth);
            dispatch(authFailed('These credentials do not belong to the selected role.'));
        }
    } catch (error) {
        dispatch(authFailed(error.response?.data?.message || error.message || 'Login failed'));
    }
};

export const registerUser = (fields, role) => async (dispatch) => {
    dispatch(authRequest());

    try {
        try {
            await createUserWithEmailAndPassword(auth, fields.email.trim(), fields.password);
        } catch (error) {
            if (error.code !== 'auth/email-already-in-use') {
                throw error;
            }
            await signInWithEmailAndPassword(auth, fields.email.trim(), fields.password);
        }
        const profileFields = { ...fields };
        delete profileFields.password;
        const result = await apiClient.post(`/${role}Reg`, profileFields);
        dispatch(authSuccess(result.data));
    } catch (error) {
            dispatch(authFailed(error.response?.data?.message || error.message || 'Registration failed'));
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
    dispatch(getFailed("Sorry the delete function has been disabled for now."));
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