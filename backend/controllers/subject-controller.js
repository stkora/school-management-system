const Subject = require('../models/subjectSchema.js');
const Teacher = require('../models/teacherSchema.js');
const Student = require('../models/studentSchema.js');
const Sclass = require('../models/sclassSchema.js');

const subjectCreate = async (req, res) => {
    try {
        const { subjects, sclassName } = req.body || {};
        const schoolId = req.user.schoolId;
        if (!Array.isArray(subjects) || subjects.length === 0 || !sclassName || !schoolId) {
            return res.status(400).send({ message: 'Select a class and add at least one subject' });
        }

        const studentClass = await Sclass.findOne({ _id: sclassName, school: schoolId });
        if (!studentClass) {
            return res.status(400).send({ message: 'Please select a valid class' });
        }

        const subjectCodes = new Set();
        for (const subject of subjects) {
            if (!subject.subName || !subject.subCode || !subject.sessions) {
                return res.status(400).send({ message: 'Subject name, code, and sessions are required' });
            }
            if (subjectCodes.has(subject.subCode)) {
                return res.status(409).send({ message: `Subject code ${subject.subCode} is duplicated` });
            }
            subjectCodes.add(subject.subCode);
            if (await Subject.findOne({ subCode: subject.subCode, school: schoolId })) {
                return res.status(409).send({ message: `Subject code ${subject.subCode} already exists` });
            }
        }

        const createdSubjects = await Subject.insertMany(subjects.map((subject) => ({
                subName: subject.subName,
                subCode: subject.subCode,
                sessions: subject.sessions,
                sclassName,
                school: schoolId,
        })));
        return res.status(201).send(createdSubjects);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to create subjects' });
    }
};

const allSubjects = async (req, res) => {
    try {
        const subjects = await Subject.find({ school: req.params.id }).populate('sclassName', 'sclassName');
        return res.send(subjects.length ? subjects : { message: 'No subjects found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load subjects' });
    }
};

const classSubjects = async (req, res) => {
    try {
        const subjects = await Subject.find({ sclassName: req.params.id });
        return res.send(subjects.length ? subjects : { message: 'No subjects found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load class subjects' });
    }
};

const freeSubjectList = async (req, res) => {
    try {
        const subjects = await Subject.find({
            sclassName: req.params.id,
            teacher: { $exists: false },
        });
        return res.send(subjects.length ? subjects : { message: 'No subjects found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load available subjects' });
    }
};

const getSubjectDetail = async (req, res) => {
    try {
        const subject = await Subject.findById(req.params.id);
        if (!subject) {
            return res.status(404).send({ message: 'No subject found' });
        }
        await subject.populate('sclassName', 'sclassName');
        await subject.populate('teacher', 'name');
        return res.send(subject);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load subject' });
    }
};

const deleteSubjectRecords = async (subjects) => {
    const ids = subjects.map((subject) => subject._id);
    await Promise.all(ids.map((id) => Subject.findByIdAndDelete(id)));
    if (ids.length) {
        await Teacher.updateMany({ teachSubject: { $in: ids } }, { $unset: { teachSubject: true } });
        await Student.updateMany({}, { $pull: { examResult: { subName: { $in: ids } } } });
        await Student.updateMany({}, { $pull: { attendance: { subName: { $in: ids } } } });
    }
    return { acknowledged: true, deletedCount: ids.length };
};

const deleteSubject = async (req, res) => {
    try {
        const subject = await Subject.findById(req.params.id);
        if (!subject) {
            return res.status(404).send({ message: 'Subject not found' });
        }
        return res.send(await deleteSubjectRecords([subject]));
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete subject' });
    }
};

const deleteSubjects = async (req, res) => {
    try {
        const subjects = await Subject.find({ school: req.params.id });
        return res.send(await deleteSubjectRecords(subjects));
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete school subjects' });
    }
};

const deleteSubjectsByClass = async (req, res) => {
    try {
        const subjects = await Subject.find({ sclassName: req.params.id });
        return res.send(await deleteSubjectRecords(subjects));
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete class subjects' });
    }
};

module.exports = {
    subjectCreate,
    freeSubjectList,
    classSubjects,
    getSubjectDetail,
    deleteSubjectsByClass,
    deleteSubjects,
    deleteSubject,
    allSubjects,
};
