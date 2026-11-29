require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { auth, db } = require('../services/firebase');

const sources = [
    { mongo: 'admins', firestore: 'admins', role: 'Admin', hasAuth: true },
    { mongo: 'students', firestore: 'students', role: 'Student', hasAuth: false },
    { mongo: 'teachers', firestore: 'teachers', role: 'Teacher', hasAuth: true },
    { mongo: 'sclasses', firestore: 'classes' },
    { mongo: 'subjects', firestore: 'subjects' },
    { mongo: 'notices', firestore: 'notices' },
    { mongo: 'complains', firestore: 'complaints' },
];

const stringifyMongoValues = (value) => {
    if (value && value._bsontype === 'ObjectId') {
        return value.toString();
    }
    if (Array.isArray(value)) {
        return value.map(stringifyMongoValues);
    }
    if (value && typeof value === 'object' && !(value instanceof Date)) {
        return Object.fromEntries(
            Object.entries(value).map(([key, child]) => [key, stringifyMongoValues(child)])
        );
    }
    return value;
};

const documentForFirestore = (record) => {
    const { _id, password, __v, ...fields } = record;
    return {
        ...stringifyMongoValues(fields),
        ...(password !== undefined && { _legacyPasswordHash: password }),
    };
};

const getExistingAuthUser = async (uid) => {
    try {
        return await auth.getUser(uid);
    } catch (error) {
        if (error.code === 'auth/user-not-found') {
            return null;
        }
        throw error;
    }
};

const ensureAuthUser = async (record, role) => {
    const uid = record._id.toString();
    const email = String(record.email || '').trim().toLowerCase();
    if (!email) {
        throw new Error(`${role} record ${uid} has no email address`);
    }

    const existing = await getExistingAuthUser(uid);
    if (existing) {
        if (existing.email.toLowerCase() !== email) {
            throw new Error(`Firebase UID ${uid} is already assigned to another email`);
        }
        return uid;
    }

    const passwordHash = record.password;
    if (typeof passwordHash === 'string' && /^\$2[aby]\$\d{2}\$/.test(passwordHash)) {
        const rounds = Number(passwordHash.slice(4, 6));
        const result = await auth.importUsers([{
            uid,
            email,
            displayName: record.name || '',
            passwordHash: Buffer.from(passwordHash),
        }], {
            hash: { algorithm: 'BCRYPT', rounds },
        });
        if (result.failureCount) {
            throw new Error(`Unable to import Firebase Auth account ${uid}`);
        }
    } else {
        await auth.createUser({
            uid,
            email,
            displayName: record.name || '',
        });
    }
    return uid;
};

const batchWrite = async (writes) => {
    for (let offset = 0; offset < writes.length; offset += 400) {
        const batch = db.batch();
        writes.slice(offset, offset + 400).forEach(({ collection, id, data }) => {
            batch.set(db.collection(collection).doc(id), data, { merge: true });
        });
        await batch.commit();
    }
};

const run = async () => {
    if (!process.env.MONGO_URL) {
        throw new Error('MONGO_URL must be set in backend/.env for the migration.');
    }
    const execute = process.argv.includes('--execute');
    await mongoose.connect(process.env.MONGO_URL);

    const loaded = await Promise.all(sources.map(async (source) => ({
        ...source,
        records: await mongoose.connection.collection(source.mongo).find({}).toArray(),
    })));

    const authRecords = loaded
        .filter((source) => source.hasAuth)
        .flatMap((source) => source.records.map((record) => ({
            ...record,
            role: source.role,
        })));
    const emailOwners = new Map();
    authRecords.forEach((record) => {
        const email = String(record.email || '').trim().toLowerCase();
        if (!email) {
            throw new Error(`${record.role} record ${record._id} has no email address`);
        }
        if (emailOwners.has(email)) {
            throw new Error(`Duplicate email across MongoDB accounts: ${email}`);
        }
        emailOwners.set(email, record._id.toString());
    });

    const counts = loaded.map(({ mongo, records }) => `${mongo}: ${records.length}`);
    console.log(execute ? 'Migration preflight passed.' : 'Dry run; no records were changed.');
    console.log(counts.join('\n'));
    if (!execute) {
        return;
    }

    for (const source of loaded) {
        for (const record of source.records) {
            const existing = await db.collection(source.firestore).doc(record._id.toString()).get();
            if (existing.exists && !existing.data()._migratedFromMongo) {
                throw new Error(`Firestore document ${source.firestore}/${record._id} already exists and was not migrated by this tool`);
            }
        }
    }

    const writes = [];
    for (const source of loaded) {
        for (const record of source.records) {
            const id = record._id.toString();
            const data = documentForFirestore(record);
            data._migratedFromMongo = true;
            if (source.role === 'Student') {
                delete data._legacyPasswordHash;
                const existing = await db.collection(source.firestore).doc(id).get();
                const current = existing.exists ? existing.data() : {};
                data.authPending = current.authUid ? false : true;
                data.authUid = current.authUid || null;
                data.email = current.email || null;
                if (!current.authUid && record.password) {
                    writes.push({
                        collection: 'studentMigrationCredentials',
                        id,
                        data: { passwordHash: record.password },
                    });
                }
            }
            if (source.hasAuth) {
                const uid = await ensureAuthUser(record, source.role);
                data.authUid = uid;
                delete data._legacyPasswordHash;
                const schoolId = source.role === 'Admin'
                    ? id
                    : String(record.school);
                writes.push({
                    collection: 'users',
                    id: uid,
                    data: {
                        uid,
                        role: source.role,
                        recordId: id,
                        schoolId,
                        email: String(record.email).trim().toLowerCase(),
                        name: record.name || '',
                    },
                });
            }
            writes.push({ collection: source.firestore, id, data });
        }
    }

    await batchWrite(writes);
    console.log('Migration completed. MongoDB records were not modified.');
};

run()
    .catch((error) => {
        console.error('Migration failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState) {
            await mongoose.disconnect();
        }
    });
