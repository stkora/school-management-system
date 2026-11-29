const Teacher = require('../models/teacherSchema.js');
const Subject = require('../models/subjectSchema.js');
const Admin = require('../models/adminSchema.js');
const Sclass = require('../models/sclassSchema.js');
const { auth } = require('../services/firebase');
const { deleteManagedUser, getUserProfile, saveUserProfile } = require('../services/user-profile');

const teacherRegister = async (req, res) => {
    const { name, email, school, teachSubject, teachSclass } = req.body || {};
    try {
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (
            typeof name !== 'string' || !name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            normalizedEmail !== (req.auth.email || '').toLowerCase() ||
            typeof school !== 'string' || !school.trim() ||
            typeof teachSclass !== 'string' || !teachSclass.trim() ||
            (teachSubject && typeof teachSubject !== 'string')
        ) {
            return res.status(400).send({ message: 'Name, matching email, school, and class are required' });
        }

        if (await getUserProfile(req.auth.uid)) {
            return res.status(409).send({ message: 'This Firebase account already has a school role' });
        }

        const [schoolExists, teacherClass] = await Promise.all([
            Admin.findById(school),
            Sclass.findOne({ _id: teachSclass, school }),
        ]);
        if (!schoolExists || !teacherClass) {
            return res.status(400).send({ message: 'Please select a valid school and class' });
        }

        if (teachSubject) {
            const subject = await Subject.findOne({ _id: teachSubject, school, sclassName: teachSclass });
            if (!subject) {
                return res.status(400).send({ message: 'Please select a subject in the chosen school and class' });
            }
        }

        const teacher = new Teacher({
            _id: req.auth.uid,
            name: name.trim(),
            email: normalizedEmail,
            role: 'Teacher',
            school,
            ...(teachSubject && { teachSubject }),
            teachSclass,
            authUid: req.auth.uid,
        });

        const existingTeacherByEmail = await Teacher.findOne({ email: normalizedEmail });

        if (existingTeacherByEmail) {
            return res.status(409).send({ message: 'Email already exists' });
        }
        const result = await teacher.save();
        if (teachSubject) {
            await Subject.findByIdAndUpdate(teachSubject, { teacher: teacher._id });
        }
        await saveUserProfile(req.auth.uid, {
            role: 'Teacher',
            recordId: result._id,
            schoolId: school,
            email: normalizedEmail,
            name: result.name,
        });
        return res.status(201).send(result);
    } catch (err) {
        return res.status(500).send({ message: 'Unable to register teacher' });
    }
};

const adminCreateTeacher = async (req, res) => {
    let authUser;
    let teacher;
    let subject;
    try {
        const body = req.body || {};
        const { name, email, password, teachSubject } = body;
        const schoolId = req.user.schoolId;
        const teachSclass = typeof body.teachSclass === 'object'
            ? body.teachSclass && body.teachSclass._id
            : body.teachSclass;
        const subjectId = typeof teachSubject === 'object' && teachSubject
            ? teachSubject._id
            : teachSubject;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (
            typeof name !== 'string' || !name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            typeof password !== 'string' || password.length < 6 ||
            typeof teachSclass !== 'string' || !teachSclass.trim()
        ) {
            return res.status(400).send({ message: 'Name, email, password, and class are required' });
        }

        const teacherClass = await Sclass.findOne({ _id: teachSclass, school: schoolId });
        if (!teacherClass) {
            return res.status(400).send({ message: 'Please select a class in your school' });
        }
        if (subjectId) {
            subject = await Subject.findOne({
                _id: subjectId,
                school: schoolId,
                sclassName: teachSclass,
            });
            if (!subject) {
                return res.status(400).send({ message: 'Please select a subject in your school and class' });
            }
        }

        authUser = await auth.createUser({ email: normalizedEmail, password, displayName: name.trim() });
        teacher = await Teacher.create({
            _id: authUser.uid,
            authUid: authUser.uid,
            name: name.trim(),
            email: normalizedEmail,
            role: 'Teacher',
            school: schoolId,
            teachSclass,
            ...(subjectId && { teachSubject: subjectId }),
        });
        if (subjectId) {
            await Subject.findByIdAndUpdate(subjectId, { teacher: teacher._id });
        }
        await saveUserProfile(authUser.uid, {
            role: 'Teacher',
            recordId: teacher._id,
            schoolId,
            email: normalizedEmail,
            name: teacher.name,
        });
        return res.status(201).send(teacher);
    } catch (error) {
        if (teacher) {
            await Teacher.findByIdAndDelete(teacher._id);
        }
        if (subject && authUser) {
            await Subject.updateOne({ _id: subject._id, teacher: authUser.uid }, { $unset: { teacher: true } });
        }
        if (authUser) {
            try {
                await auth.deleteUser(authUser.uid);
            } catch (cleanupError) {
                console.error('Unable to remove incomplete Firebase teacher account:', cleanupError.message);
            }
        }
        const status = error.code === 'auth/email-already-exists' ? 409 :
            error.code === 'auth/invalid-password' ? 400 : 500;
        return res.status(status).send({
            message: status === 409
                ? 'Email already exists'
                : status === 400
                    ? 'Password must be at least 6 characters'
                    : 'Unable to create teacher account',
        });
    }
};

const getTeachers = async (req, res) => {
    try {
        let teachers = await Teacher.find({ school: req.params.id })
            .populate("teachSubject", "subName")
            .populate("teachSclass", "sclassName");
        if (teachers.length > 0) {
            let modifiedTeachers = teachers.map((teacher) => {
                const result = teacher.toObject();
                delete result.password;
                return result;
            });
            res.send(modifiedTeachers);
        } else {
            res.send({ message: "No teachers found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getTeacherDetail = async (req, res) => {
    try {
        let teacher = await Teacher.findById(req.params.id)
            .populate("teachSubject", "subName sessions")
            .populate("school", "schoolName")
            .populate("teachSclass", "sclassName")
        if (teacher) {
            res.send(teacher);
        }
        else {
            res.send({ message: "No teacher found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const updateTeacherSubject = async (req, res) => {
    const { teacherId, teachSubject } = req.body;
    try {
        const teacher = await Teacher.findOne({ _id: teacherId, school: req.user.schoolId });
        if (!teacher) {
            return res.status(404).send({ message: 'Teacher not found in your school' });
        }
        const subject = await Subject.findOne({
            _id: teachSubject,
            school: req.user.schoolId,
            sclassName: teacher.teachSclass,
        });
        if (!subject) {
            return res.status(404).send({ message: 'Teacher or subject not found in your school' });
        }
        if (teacher.teachSubject && teacher.teachSubject !== teachSubject) {
            await Subject.updateOne({ _id: teacher.teachSubject }, { $unset: { teacher: true } });
        }
        teacher.teachSubject = teachSubject;
        await teacher.save();
        await Subject.findByIdAndUpdate(teachSubject, { teacher: teacher._id });
        return res.send(teacher);
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeacher = async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.params.id);
        if (!teacher) {
            return res.status(404).send({ message: 'Teacher not found' });
        }
        await deleteManagedUser(teacher.authUid);
        const deletedTeacher = await Teacher.findByIdAndDelete(req.params.id);
        await Subject.updateOne({ teacher: deletedTeacher._id }, { $unset: { teacher: true } });

        return res.send(deletedTeacher);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete teacher' });
    }
};

const deleteTeachers = async (req, res) => {
    try {
        const teachers = await Teacher.find({ school: req.params.id });
        if (teachers.length === 0) {
            return res.send({ message: "No teachers found to delete" });
        }
        await Promise.all(teachers.map((teacher) => deleteManagedUser(teacher.authUid)));
        const teacherIds = teachers.map((teacher) => teacher._id);
        const deletionResult = await Teacher.deleteMany({ school: req.params.id });

        await Subject.updateMany(
            { teacher: { $in: teacherIds } },
            { $unset: { teacher: true } }
        );

        return res.send(deletionResult);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete teachers' });
    }
};

const deleteTeachersByClass = async (req, res) => {
    try {
        const teachers = await Teacher.find({ teachSclass: req.params.id });
        if (teachers.length === 0) {
            return res.send({ message: "No teachers found to delete" });
        }
        await Promise.all(teachers.map((teacher) => deleteManagedUser(teacher.authUid)));
        const teacherIds = teachers.map((teacher) => teacher._id);
        const deletionResult = await Teacher.deleteMany({ teachSclass: req.params.id });

        await Subject.updateMany(
            { teacher: { $in: teacherIds } },
            { $unset: { teacher: true } }
        );

        return res.send(deletionResult);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete class teachers' });
    }
};

const teacherAttendance = async (req, res) => {
    const { status, date } = req.body;

    try {
        const teacher = await Teacher.findById(req.params.id);

        if (!teacher) {
            return res.send({ message: 'Teacher not found' });
        }

        const existingAttendance = teacher.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString()
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            teacher.attendance.push({ date, status });
        }

        const result = await teacher.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error)
    }
};

module.exports = {
    teacherRegister,
    adminCreateTeacher,
    getTeachers,
    getTeacherDetail,
    updateTeacherSubject,
    deleteTeacher,
    deleteTeachers,
    deleteTeachersByClass,
    teacherAttendance
};