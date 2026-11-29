const { db } = require('./firebase');

const collectionNames = {
    admin: 'admins',
    student: 'students',
    teacher: 'teachers',
    sclass: 'classes',
    subject: 'subjects',
    notice: 'notices',
    complain: 'complaints',
    timetable: 'timetables',
    assignment: 'assignments',
    submission: 'submissions',
    fee: 'fees',
    exam: 'exams',
};

const referenceCollections = {
    school: 'admins',
    sclassName: 'classes',
    teachSubject: 'subjects',
    teachSclass: 'classes',
    teacher: 'teachers',
    user: 'students',
    subName: 'subjects',
    subject: 'subjects',
    student: 'students',
    assignment: 'assignments',
};

const plainValue = (value) => {
    if (value instanceof Date) {
        return value;
    }
    if (value && typeof value.toDate === 'function') {
        return value.toDate();
    }
    if (Array.isArray(value)) {
        return value.map(plainValue);
    }
    if (value && typeof value === 'object') {
        if (value._bsontype === 'ObjectId') {
            return value.toString();
        }
        return Object.fromEntries(
            Object.entries(value).map(([key, child]) => [key, plainValue(child)])
        );
    }
    return value;
};

const firestoreValue = (value) => {
    if (Array.isArray(value)) {
        return value.map(firestoreValue);
    }
    if (value && value._bsontype === 'ObjectId') {
        return value.toString();
    }
    if (value && typeof value === 'object' && !(value instanceof Date)) {
        return Object.fromEntries(
            Object.entries(value)
                .filter(([, child]) => child !== undefined)
                .map(([key, child]) => [key, firestoreValue(child)])
        );
    }
    return value;
};

const getPath = (object, path) => path.split('.').reduce((value, key) => {
    if (Array.isArray(value)) {
        return value.flatMap((item) => item == null ? [] : [item[key]]);
    }
    return value == null ? undefined : value[key];
}, object);

const setPath = (object, path, value) => {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((current, key) => {
        if (!current[key] || typeof current[key] !== 'object') {
            current[key] = {};
        }
        return current[key];
    }, object);
    target[lastKey] = value;
};

const removePath = (object, path) => {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((current, key) => current && current[key], object);
    if (target) {
        delete target[lastKey];
    }
};

const comparable = (value) => {
    if (value instanceof Date) {
        return value.getTime();
    }
    if (value && value._bsontype === 'ObjectId') {
        return value.toString();
    }
    return value;
};

const matchesValue = (actual, expected) => {
    if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
        if ('$exists' in expected) {
            return expected.$exists ? actual !== undefined && actual !== null : actual === undefined || actual === null;
        }
        if ('$in' in expected) {
            return expected.$in.some((value) => comparable(actual) === comparable(value));
        }
    }
    return comparable(actual) === comparable(expected);
};

const matchesFilter = (document, filter = {}) => Object.entries(filter).every(([path, expected]) => {
    const actualValues = getPath(document, path);
    const values = Array.isArray(actualValues) ? actualValues : [actualValues];
    if (expected && typeof expected === 'object' && '$exists' in expected) {
        return matchesValue(values.some((value) => value !== undefined && value !== null) ? true : undefined, expected);
    }
    return values.some((actual) => matchesValue(actual, expected));
});

const cleanDocument = (data) => Object.fromEntries(
    Object.entries(data).filter(([key, value]) => key !== '_doc' && value !== undefined)
        .map(([key, value]) => [key, firestoreValue(value)])
);

const applyUpdate = (document, update) => {
    const operatorUpdate = Object.keys(update).some((key) => key.startsWith('$'));
    if (!operatorUpdate) {
        Object.assign(document, update);
        return document;
    }

    Object.entries(update.$set || {}).forEach(([path, value]) => setPath(document, path, value));
    Object.keys(update.$unset || {}).forEach((path) => removePath(document, path));
    Object.entries(update.$push || {}).forEach(([path, value]) => {
        const array = getPath(document, path);
        const nextValues = value && value.$each ? value.$each : [value];
        setPath(document, path, [...(Array.isArray(array) ? array : []), ...nextValues]);
    });
    Object.entries(update.$pull || {}).forEach(([path, criteria]) => {
        const array = getPath(document, path);
        if (Array.isArray(array)) {
            setPath(document, path, array.filter((item) => !matchesFilter(item, criteria)));
        }
    });
    return document;
};

const fieldsFor = (data, selection) => {
    if (!selection) {
        return data;
    }
    const fields = selection.split(/\s+/).filter(Boolean);
    return Object.fromEntries(
        Object.entries(data).filter(([key]) => key === '_id' || fields.includes(key))
    );
};

class FirestoreDocument {
    constructor(model, id, data = {}) {
        Object.assign(this, plainValue(data));
        this._id = id || this._id;
        Object.defineProperty(this, '_model', { value: model, enumerable: false });
        Object.defineProperty(this, '_doc', { get: () => this, enumerable: false });
    }

    toObject() {
        return Object.fromEntries(
            Object.entries(this).filter(([key]) => key !== '_doc' && key !== '_model')
        );
    }

    toJSON() {
        return this.toObject();
    }

    async save() {
        if (!this._id) {
            this._id = db.collection(this._model.collectionName).doc().id;
        }
        await db.collection(this._model.collectionName)
            .doc(String(this._id))
            .set(cleanDocument(this.toObject()));
        return this;
    }

    async populate(path, selection) {
        const [parentPath, nestedPath] = path.split('.');
        if (nestedPath) {
            const rows = this[parentPath];
            if (Array.isArray(rows)) {
                this[parentPath] = await Promise.all(rows.map(async (row) => ({
                    ...row,
                    [nestedPath]: await populateReference(nestedPath, row[nestedPath], selection),
                })));
            }
            return this;
        }
        this[parentPath] = await populateReference(parentPath, this[parentPath], selection);
        return this;
    }
}

const populateReference = async (path, id, selection) => {
    if (!id) {
        return null;
    }
    const collectionName = referenceCollections[path];
    if (!collectionName) {
        return id;
    }
    const refId = typeof id === 'object' ? id._id : id;
    const snapshot = await db.collection(collectionName).doc(String(refId)).get();
    if (!snapshot.exists) {
        return null;
    }
    const data = { _id: snapshot.id, ...plainValue(snapshot.data()) };
    return fieldsFor(data, selection);
};

class FirestoreQuery {
    constructor(model, filter, single = false, id = null) {
        this.model = model;
        this.filter = filter || {};
        this.single = single;
        this.id = id;
        this.populates = [];
        this.sorting = null;
    }

    populate(path, selection) {
        this.populates.push([path, selection]);
        return this;
    }

    sort(order) {
        this.sorting = order;
        return this;
    }

    async exec() {
        const collection = db.collection(this.model.collectionName);
        let rows;
        if (this.id !== null) {
            const snapshot = await collection.doc(String(this.id)).get();
            rows = snapshot.exists
                ? [new this.model({ _id: snapshot.id, ...snapshot.data() })]
                : [];
        } else {
            const snapshot = await collection.get();
            rows = snapshot.docs
                .map((item) => new this.model({ _id: item.id, ...item.data() }))
                .filter((item) => matchesFilter(item, this.filter));
        }

        if (this.sorting) {
            const [field, direction] = Object.entries(this.sorting)[0];
            rows.sort((a, b) => {
                const left = getPath(a, field);
                const right = getPath(b, field);
                const comparison = String(left || '').localeCompare(String(right || ''), undefined, { numeric: true });
                return direction < 0 ? -comparison : comparison;
            });
        }

        if (this.single) {
            rows = rows.slice(0, 1);
        }

        for (const [path, selection] of this.populates) {
            await Promise.all(rows.map((item) => item.populate(path, selection)));
        }
        return this.single ? rows[0] || null : rows;
    }

    then(resolve, reject) {
        return this.exec().then(resolve, reject);
    }
}

const makeModel = (modelName) => {
    const collectionName = collectionNames[modelName];
    if (!collectionName) {
        throw new Error(`Unknown Firestore model: ${modelName}`);
    }

    class Model extends FirestoreDocument {
        constructor(data = {}) {
            const { _id, ...fields } = data;
            if (modelName === 'student') {
                fields.examResult = fields.examResult || [];
                fields.attendance = fields.attendance || [];
            }
            if (modelName === 'teacher') {
                fields.attendance = fields.attendance || [];
            }
            super(Model, _id, fields);
        }

        static find(filter = {}) {
            return new FirestoreQuery(Model, filter);
        }

        static findOne(filter = {}) {
            return new FirestoreQuery(Model, filter, true);
        }

        static findById(id) {
            return new FirestoreQuery(Model, {}, true, id);
        }

        static async create(data) {
            return new Model(data).save();
        }

        static async insertMany(items) {
            return Promise.all(items.map((item) => Model.create(item)));
        }

        static async findByIdAndUpdate(id, update) {
            const document = await Model.findById(id);
            if (!document) {
                return null;
            }
            applyUpdate(document, update);
            return document.save();
        }

        static async findOneAndUpdate(filter, update) {
            const document = await Model.findOne(filter);
            if (!document) {
                return null;
            }
            applyUpdate(document, update);
            return document.save();
        }

        static async findByIdAndDelete(id) {
            const document = await Model.findById(id);
            if (document) {
                await db.collection(collectionName).doc(String(id)).delete();
            }
            return document;
        }

        static async deleteMany(filter = {}) {
            const documents = await Model.find(filter);
            await Promise.all(documents.map((document) =>
                db.collection(collectionName).doc(String(document._id)).delete()
            ));
            return { acknowledged: true, deletedCount: documents.length };
        }

        static async updateOne(filter, update) {
            const document = await Model.findOne(filter);
            if (!document) {
                return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
            }
            applyUpdate(document, update);
            await document.save();
            return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
        }

        static async updateMany(filter, update) {
            const documents = await Model.find(filter);
            for (let offset = 0; offset < documents.length; offset += 400) {
                const batch = db.batch();
                documents.slice(offset, offset + 400).forEach((document) => {
                    applyUpdate(document, update);
                    batch.set(
                        db.collection(collectionName).doc(String(document._id)),
                        cleanDocument(document.toObject())
                    );
                });
                await batch.commit();
            }
            return { acknowledged: true, matchedCount: documents.length, modifiedCount: documents.length };
        }
    }

    Model.collectionName = collectionName;
    Model.modelName = modelName;
    return Model;
};

module.exports = makeModel;
